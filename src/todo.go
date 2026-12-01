package src

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Todo represents a single task item with optional Markdown note content and tags.
type Todo struct {
	ID        string   `json:"id"`
	Title     string   `json:"title"`
	Content   string   `json:"content"`
	Tags      []string `json:"tags"`
	Completed bool     `json:"completed"`
	CreatedAt int64    `json:"createdAt"`
}

type todoStore struct {
	Todos []Todo   `json:"todos"`
	Tags  []string `json:"tags"`
}

// TodoService provides thread-safe CRUD operations for todos and tags with JSON persistence.
type TodoService struct {
	mu       sync.Mutex
	loaded   bool
	filePath string
	todos    []Todo
	tags     []string
}

// NewTodoService creates a TodoService backed by the user's config directory.
func NewTodoService() *TodoService {
	path := ""
	if dir, err := os.UserConfigDir(); err == nil && dir != "" {
		path = filepath.Join(dir, "nimble", "todos.json")
	}
	return &TodoService{filePath: path}
}

func (s *TodoService) ensureLoadedLocked() {
	if s.loaded {
		return
	}
	s.loaded = true
	if s.filePath == "" {
		return
	}
	data, err := os.ReadFile(s.filePath)
	if err != nil && os.IsNotExist(err) {
		legacy := filepath.Join(filepath.Dir(filepath.Dir(s.filePath)), "nimdock", "todos.json")
		data, err = os.ReadFile(legacy)
	}
	if err != nil {
		return
	}
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 {
		return
	}

	if trimmed[0] == '[' {
		var legacy []Todo
		if err := json.Unmarshal(trimmed, &legacy); err == nil {
			var seeded []string
			for i := range legacy {
				legacy[i].Tags = normalizeTags(legacy[i].Tags)
				seeded = append(seeded, legacy[i].Tags...)
			}
			s.todos = legacy
			s.tags = normalizeTags(seeded)
		}
		return
	}

	var store todoStore
	if err := json.Unmarshal(trimmed, &store); err == nil {
		for i := range store.Todos {
			store.Todos[i].Tags = normalizeTags(store.Todos[i].Tags)
		}
		s.todos = store.Todos
		s.tags = normalizeTags(store.Tags)
	}
}

func (s *TodoService) saveLocked() error {
	if s.filePath == "" {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(s.filePath), 0o755); err != nil {
		return err
	}
	store := todoStore{
		Todos: s.todos,
		Tags:  s.tags,
	}
	data, err := json.MarshalIndent(store, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(s.filePath, data, 0o644)
}

func newTodoID() string {
	var b [8]byte
	if _, err := rand.Read(b[:]); err == nil {
		return hex.EncodeToString(b[:])
	}
	return time.Now().Format("20060102150405.000000000")
}

func normalizeTag(raw string) string {
	return strings.ToLower(strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(raw), "#")))
}

func normalizeTags(raw []string) []string {
	out := make([]string, 0, len(raw))
	seen := make(map[string]struct{}, len(raw))
	for _, tag := range raw {
		cleaned := normalizeTag(tag)
		if cleaned == "" {
			continue
		}
		if _, exists := seen[cleaned]; exists {
			continue
		}
		seen[cleaned] = struct{}{}
		out = append(out, cleaned)
	}
	return out
}

func (s *TodoService) ensureTagsRegisteredLocked(tags []string) {
	if len(tags) == 0 {
		return
	}
	s.tags = normalizeTags(append(s.tags, tags...))
}

func cloneTodo(t Todo) Todo {
	tags := make([]string, len(t.Tags))
	copy(tags, t.Tags)
	t.Tags = tags
	return t
}

func (s *TodoService) copyTagsLocked() []string {
	out := make([]string, len(s.tags))
	copy(out, s.tags)
	return out
}

// List returns all todos ordered newest-first.
func (s *TodoService) List() ([]Todo, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	out := make([]Todo, len(s.todos))
	for i, t := range s.todos {
		out[i] = cloneTodo(t)
	}
	return out, nil
}

// ListTags returns all configured tags.
func (s *TodoService) ListTags() ([]string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	return s.copyTagsLocked(), nil
}

// CreateTag adds a new tag if it does not already exist.
func (s *TodoService) CreateTag(name string) ([]string, error) {
	cleaned := normalizeTag(name)
	if cleaned == "" {
		return nil, errors.New("tag name cannot be empty")
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	for _, existing := range s.tags {
		if existing == cleaned {
			return nil, errors.New("tag already exists")
		}
	}
	s.tags = append(s.tags, cleaned)
	if err := s.saveLocked(); err != nil {
		return nil, err
	}
	return s.copyTagsLocked(), nil
}

// RenameTag renames a tag across the tag registry and all todos.
func (s *TodoService) RenameTag(oldName string, newName string) ([]string, error) {
	prev := normalizeTag(oldName)
	next := normalizeTag(newName)
	if prev == "" || next == "" {
		return nil, errors.New("tag name cannot be empty")
	}
	if prev == next {
		s.mu.Lock()
		defer s.mu.Unlock()
		s.ensureLoadedLocked()
		return s.copyTagsLocked(), nil
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	found := false
	updatedTags := make([]string, 0, len(s.tags))
	for _, t := range s.tags {
		if t == prev {
			found = true
			updatedTags = append(updatedTags, next)
		} else {
			updatedTags = append(updatedTags, t)
		}
	}
	if !found {
		return nil, errors.New("tag not found")
	}
	s.tags = normalizeTags(updatedTags)

	for i := range s.todos {
		changed := false
		for j, tag := range s.todos[i].Tags {
			if tag == prev {
				s.todos[i].Tags[j] = next
				changed = true
			}
		}
		if changed {
			s.todos[i].Tags = normalizeTags(s.todos[i].Tags)
		}
	}

	if err := s.saveLocked(); err != nil {
		return nil, err
	}
	return s.copyTagsLocked(), nil
}

// DeleteTag deletes a tag and removes it from all todos.
func (s *TodoService) DeleteTag(name string) ([]string, error) {
	target := normalizeTag(name)
	if target == "" {
		return nil, errors.New("tag name cannot be empty")
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	nextTags := make([]string, 0, len(s.tags))
	for _, t := range s.tags {
		if t != target {
			nextTags = append(nextTags, t)
		}
	}
	s.tags = nextTags

	for i := range s.todos {
		filtered := make([]string, 0, len(s.todos[i].Tags))
		for _, tag := range s.todos[i].Tags {
			if tag != target {
				filtered = append(filtered, tag)
			}
		}
		s.todos[i].Tags = filtered
	}

	if err := s.saveLocked(); err != nil {
		return nil, err
	}
	return s.copyTagsLocked(), nil
}

// Add creates a single new todo item with a title, optional Markdown content, and tags.
func (s *TodoService) Add(title string, content string, tags []string) (Todo, error) {
	trimmed := strings.TrimSpace(title)
	if trimmed == "" {
		return Todo{}, errors.New("title cannot be empty")
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	cleanTags := normalizeTags(tags)
	s.ensureTagsRegisteredLocked(cleanTags)

	todo := Todo{
		ID:        newTodoID(),
		Title:     trimmed,
		Content:   content,
		Tags:      cleanTags,
		Completed: false,
		CreatedAt: time.Now().UnixMilli(),
	}
	s.todos = append([]Todo{todo}, s.todos...)
	if err := s.saveLocked(); err != nil {
		return Todo{}, err
	}
	return cloneTodo(todo), nil
}

// Update updates the title, Markdown content, and tags of the single todo matching id.
func (s *TodoService) Update(id string, title string, content string, tags []string) (Todo, error) {
	trimmed := strings.TrimSpace(title)
	if trimmed == "" {
		return Todo{}, errors.New("title cannot be empty")
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	cleanTags := normalizeTags(tags)
	s.ensureTagsRegisteredLocked(cleanTags)

	for i := range s.todos {
		if s.todos[i].ID == id {
			s.todos[i].Title = trimmed
			s.todos[i].Content = content
			s.todos[i].Tags = cleanTags
			if err := s.saveLocked(); err != nil {
				return Todo{}, err
			}
			return cloneTodo(s.todos[i]), nil
		}
	}
	return Todo{}, errors.New("todo not found")
}

// Toggle flips the completed status of the todo matching id.
func (s *TodoService) Toggle(id string) (Todo, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	for i := range s.todos {
		if s.todos[i].ID == id {
			s.todos[i].Completed = !s.todos[i].Completed
			if err := s.saveLocked(); err != nil {
				return Todo{}, err
			}
			return cloneTodo(s.todos[i]), nil
		}
	}
	return Todo{}, errors.New("todo not found")
}

// Delete removes the todo matching id.
func (s *TodoService) Delete(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	for i := range s.todos {
		if s.todos[i].ID == id {
			s.todos = append(s.todos[:i], s.todos[i+1:]...)
			return s.saveLocked()
		}
	}
	return errors.New("todo not found")
}

// ClearCompleted removes all completed todos.
func (s *TodoService) ClearCompleted() error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.ensureLoadedLocked()

	remaining := make([]Todo, 0, len(s.todos))
	for _, t := range s.todos {
		if !t.Completed {
			remaining = append(remaining, t)
		}
	}
	s.todos = remaining
	return s.saveLocked()
}
