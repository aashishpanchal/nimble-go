// Must be imported before @wailsio/runtime so this capture listener runs
// ahead of @wailsio/runtime/dist/drag.js. When AppKit starts a native window
// resize on a border, the webview never receives mousedown; if fast cursor
// movement enters the webview with the primary button held, drag.js would
// otherwise synthesize a press and invoke wails:drag mid-resize.
let mouseDownInWebview = false;

if (typeof window !== 'undefined') {
	window.addEventListener(
		'mousedown',
		(e: MouseEvent) => {
			if (e.button === 0) {
				mouseDownInWebview = true;
			}
		},
		{capture: true},
	);

	window.addEventListener(
		'mouseup',
		(e: MouseEvent) => {
			if (e.button === 0) {
				mouseDownInWebview = false;
			}
		},
		{capture: true},
	);

	window.addEventListener('blur', () => {
		mouseDownInWebview = false;
	});

	window.addEventListener(
		'mousemove',
		(e: MouseEvent) => {
			if ((e.buttons & 1) === 0) {
				mouseDownInWebview = false;
				return;
			}
			if (!mouseDownInWebview) {
				e.stopImmediatePropagation();
			}
		},
		{capture: true},
	);
}
