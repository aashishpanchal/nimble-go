import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
	formatTime,
	mergeTags,
	normalizeTag,
	stripMdExtension,
	tagsEqual,
	toggleTagInList,
} from './format';

describe('format helpers', () => {
	it('strips supported markdown and text extensions', () => {
		assert.equal(stripMdExtension('roadmap.md'), 'roadmap');
		assert.equal(stripMdExtension('notes.MARKDOWN'), 'notes');
		assert.equal(stripMdExtension('todo.txt'), 'todo');
		assert.equal(stripMdExtension('spec.v2.md'), 'spec.v2');
	});

	it('normalizes tags and merges unique tags', () => {
		assert.equal(normalizeTag('  ##Work  '), 'work');
		assert.deepEqual(mergeTags(['work'], ' #Urgent, work,  docs '), [
			'work',
			'urgent',
			'docs',
		]);
		assert.deepEqual(mergeTags(['work'], '   , '), ['work']);
	});

	it('toggles and compares tag lists', () => {
		assert.deepEqual(toggleTagInList(['work'], 'urgent'), [
			'work',
			'urgent',
		]);
		assert.deepEqual(toggleTagInList(['work', 'urgent'], 'work'), [
			'urgent',
		]);
		assert.equal(tagsEqual(['a', 'b'], ['a', 'b']), true);
		assert.equal(tagsEqual(['a'], ['a', 'b']), false);
	});

	it('formats non-zero timestamps and returns empty for 0', () => {
		assert.equal(formatTime(0), '');
		assert.ok(formatTime(1_700_000_000_000).length > 0);
	});
});
