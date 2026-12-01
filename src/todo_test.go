package src

import (
	"os"
	"path/filepath"
	"slices"
	"testing"
)

func newTestService(t *testing.T) (*TodoService, string) {
	t.Helper()
	filePath := filepath.Join(t.TempDir(), "nimble", "todos.json")
	return &TodoService{filePath: filePath}, filePath
}

func TestTodoServiceCRUDAndPersistence(t *testing.T) {
	svc, filePath := newTestService(t)

	if _, err := svc.Add("   ", "", nil); err == nil {
		t.Fatal("expected error for empty title")
	}

	first, err := svc.Add("  First task  ", "# Notes\nhello", []string{"#Work", "urgent", "work"})
	if err != nil {
		t.Fatalf("Add first failed: %v", err)
	}
	if first.Title != "First task" {
		t.Fatalf("expected trimmed title, got %q", first.Title)
	}
	if !slices.Equal(first.Tags, []string{"work", "urgent"}) {
		t.Fatalf("expected normalized tags [work urgent], got %v", first.Tags)
	}

	second, err := svc.Add("Second task", "", nil)
	if err != nil {
		t.Fatalf("Add second failed: %v", err)
	}

	items, err := svc.List()
	if err != nil {
		t.Fatalf("List failed: %v", err)
	}
	if len(items) != 2 || items[0].ID != second.ID || items[1].ID != first.ID {
		t.Fatalf("expected newest-first order [second first], got %+v", items)
	}

	toggled, err := svc.Toggle(first.ID)
	if err != nil || !toggled.Completed {
		t.Fatalf("Toggle failed: %+v, err=%v", toggled, err)
	}

	updated, err := svc.Update(second.ID, "Updated second", "body", []string{"docs"})
	if err != nil {
		t.Fatalf("Update failed: %v", err)
	}
	if updated.Title != "Updated second" || updated.Content != "body" || !slices.Equal(updated.Tags, []string{"docs"}) {
		t.Fatalf("unexpected updated todo: %+v", updated)
	}

	if err := svc.ClearCompleted(); err != nil {
		t.Fatalf("ClearCompleted failed: %v", err)
	}

	// Reload from disk with a fresh service instance.
	reloaded := &TodoService{filePath: filePath}
	remaining, err := reloaded.List()
	if err != nil {
		t.Fatalf("reloaded List failed: %v", err)
	}
	if len(remaining) != 1 || remaining[0].ID != second.ID {
		t.Fatalf("expected only second task after ClearCompleted, got %+v", remaining)
	}

	if err := reloaded.Delete(second.ID); err != nil {
		t.Fatalf("Delete failed: %v", err)
	}
	if err := reloaded.Delete("missing-id"); err == nil {
		t.Fatal("expected error deleting missing todo")
	}
}

func TestTodoServiceTags(t *testing.T) {
	svc, _ := newTestService(t)

	tags, err := svc.CreateTag("  #Design ")
	if err != nil {
		t.Fatalf("CreateTag failed: %v", err)
	}
	if !slices.Equal(tags, []string{"design"}) {
		t.Fatalf("expected [design], got %v", tags)
	}

	if _, err := svc.CreateTag("design"); err == nil {
		t.Fatal("expected duplicate tag error")
	}
	if _, err := svc.CreateTag("   "); err == nil {
		t.Fatal("expected empty tag error")
	}

	todo, err := svc.Add("UI Polish", "", []string{"design"})
	if err != nil {
		t.Fatalf("Add failed: %v", err)
	}

	tags, err = svc.RenameTag("design", "ui")
	if err != nil {
		t.Fatalf("RenameTag failed: %v", err)
	}
	if !slices.Equal(tags, []string{"ui"}) {
		t.Fatalf("expected [ui], got %v", tags)
	}

	items, _ := svc.List()
	if len(items) != 1 || !slices.Equal(items[0].Tags, []string{"ui"}) {
		t.Fatalf("expected todo tag renamed to [ui], got %+v", items)
	}

	tags, err = svc.DeleteTag("ui")
	if err != nil {
		t.Fatalf("DeleteTag failed: %v", err)
	}
	if len(tags) != 0 {
		t.Fatalf("expected empty tags after DeleteTag, got %v", tags)
	}

	items, _ = svc.List()
	if len(items[0].Tags) != 0 || items[0].ID != todo.ID {
		t.Fatalf("expected todo tags cleared after DeleteTag, got %+v", items)
	}
}

func TestTodoServiceLegacyNimdockFallback(t *testing.T) {
	root := t.TempDir()
	legacyDir := filepath.Join(root, "nimdock")
	if err := os.MkdirAll(legacyDir, 0o755); err != nil {
		t.Fatalf("mkdir legacy: %v", err)
	}
	legacyJSON := `[{"id":"legacy-1","title":"Legacy task","content":"","tags":["OldTag"],"completed":false,"createdAt":123}]`
	if err := os.WriteFile(filepath.Join(legacyDir, "todos.json"), []byte(legacyJSON), 0o644); err != nil {
		t.Fatalf("write legacy file: %v", err)
	}

	svc := &TodoService{filePath: filepath.Join(root, "nimble", "todos.json")}
	items, err := svc.List()
	if err != nil {
		t.Fatalf("List failed: %v", err)
	}
	if len(items) != 1 || items[0].ID != "legacy-1" || !slices.Equal(items[0].Tags, []string{"oldtag"}) {
		t.Fatalf("unexpected migrated legacy items: %+v", items)
	}

	tags, err := svc.ListTags()
	if err != nil || !slices.Equal(tags, []string{"oldtag"}) {
		t.Fatalf("expected seeded tag [oldtag], got %v (err=%v)", tags, err)
	}
}
