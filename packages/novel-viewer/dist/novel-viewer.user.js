// ==UserScript==
// @name         토끼 소설 뷰어
// @namespace    https://github.com/wkair/tampermonkey-scripts
// @version      261209000004
// @description  소설 한 쪽 보기와 이어읽기, 회차 이동 및 사이트 책갈피
// @downloadURL  https://raw.githubusercontent.com/wkair/tampermonkey-scripts/main/packages/novel-viewer/dist/novel-viewer.user.js
// @updateURL    https://raw.githubusercontent.com/wkair/tampermonkey-scripts/main/packages/novel-viewer/dist/novel-viewer.user.js
// @match        https://newtoki1.org/novel/*/*
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function() {
	"use strict";
	var style_default = "#nv-launch,#nv-reader button,#nv-reader select{background:var(--nv-panel,#fff);min-height:44px;color:var(--nv-ink,#262724);cursor:pointer;border:1px solid #8888;border-radius:10px;padding:6px 12px;font:500 15px/1.3 system-ui,sans-serif}#nv-launch{right:16px;bottom:max(18px, env(safe-area-inset-bottom));z-index:99999;position:fixed;box-shadow:0 2px 12px #0002}#nv-reader{--nv-bg:#fff;--nv-panel:#fafafa;--nv-ink:#262724;z-index:2147483646;background:var(--nv-bg);color:var(--nv-ink);font:16px/1.5 system-ui,sans-serif;position:fixed;inset:0}#nv-reader[data-theme=paper]{--nv-bg:#f3ead6;--nv-panel:#fff5e1;--nv-ink:#382e21}#nv-reader[data-theme=dark]{--nv-bg:#191b1c;--nv-panel:#292c2d;--nv-ink:#e6e3dc}#nv-reader [hidden],#nv-launch[hidden]{display:none!important}#nv-scroll{inset:max(12px, env(safe-area-inset-top)) 0 max(12px, env(safe-area-inset-bottom));overscroll-behavior:contain;overflow-anchor:none;scrollbar-width:thin;position:absolute;overflow:auto}#nv-reader[data-mode=page] #nv-scroll{touch-action:pinch-zoom;overflow:hidden}#nv-reader .theme-novel-content{box-sizing:border-box;width:100%;max-width:var(--nv-width);min-height:0;color:var(--nv-ink);--theme-novel-text-color:var(--nv-ink);--novel-think-color:var(--nv-ink);line-height:var(--nv-leading);background:0 0;margin:auto;padding:6px clamp(16px,4vw,40px)}#nv-reader[data-theme=dark] .theme-novel-content{--theme-novel-link-color:#a9cfff}#nv-end{margin:16px auto 24px;display:block}#nv-menu{bottom:max(10px, env(safe-area-inset-bottom));box-sizing:border-box;background:var(--nv-panel);border:1px solid #8886;border-radius:16px;width:max-content;max-width:calc(100% - 16px);max-height:85%;padding:10px;position:absolute;left:50%;overflow:auto;transform:translate(-50%);box-shadow:0 6px 24px #0003}#nv-menu nav,#nv-settings{flex-wrap:wrap;justify-content:center;align-items:center;gap:5px;display:flex}#nv-reader button:disabled{opacity:.45;cursor:default}#nv-reader button[aria-pressed=true]{background:var(--nv-ink);color:var(--nv-bg)}#nv-reader :focus-visible,#nv-launch:focus-visible{outline-offset:1px;outline:3px solid #528bc9}#nv-info{text-align:center;margin:0 0 6px;font-size:14px}#nv-settings{padding-top:8px}#nv-settings label{font:inherit;margin:0}#nv-menu button[aria-pressed]:before{content:\"\";vertical-align:-2px;clip-path:polygon(0 0,100% 0,100% 100%,50% 76%,0 100%,0 0,15% 12%,15% 80%,50% 62%,85% 80%,85% 12%,15% 12%);background:currentColor;width:12px;height:16px;margin-right:6px;display:inline-block}#nv-menu button[aria-pressed=true]:before{clip-path:polygon(0 0,100% 0,100% 100%,50% 76%,0 100%)}";
	(() => {
		if (!/^\/novel\/\d+\/\d+\/?$/.test(location.pathname) || document.querySelector("#nv-launch")) return;
		const episode = location.pathname;
		const query = (selector) => document.querySelector(selector);
		const ready = "[data-theme-novel-content][data-theme-novel-rendered=\"1\"]";
		const bookmarkSelector = ".theme-novel-nav [data-theme-episode-bookmark]";
		const key = "toki-novel:";
		function read(storage, name, fallback) {
			try {
				return JSON.parse(window[storage].getItem(key + name)) ?? fallback;
			} catch {
				return fallback;
			}
		}
		function write(storage, name, value) {
			try {
				window[storage].setItem(key + name, JSON.stringify(value));
			} catch {}
		}
		const choices = {
			mode: [["page", "한 쪽씩"], ["scroll", "스크롤"]],
			nextTap: [["right", "오른쪽이 다음"], ["left", "왼쪽이 다음"]],
			theme: [
				["light", "밝게"],
				["paper", "종이색"],
				["dark", "어둡게"]
			],
			leading: [
				["1.6", "좁게"],
				["1.85", "기본"],
				["2.1", "넓게"]
			],
			width: [
				["600px", "좁게"],
				["768px", "기본"],
				["960px", "넓게"]
			]
		};
		const prefs = {
			mode: "page",
			nextTap: "right",
			theme: "light",
			leading: "1.85",
			width: "768px"
		};
		const saved = read("localStorage", "settings", {});
		for (const name of Object.keys(prefs)) if (choices[name].some(([value]) => value === saved[name])) prefs[name] = saved[name];
		const style = document.createElement("style");
		style.textContent = style_default;
		document.head.append(style);
		function button(label, action) {
			const el = document.createElement("button");
			el.type = "button";
			el.textContent = label;
			el.addEventListener("click", action);
			return el;
		}
		const launch = button("소설 뷰어", () => open());
		launch.id = "nv-launch";
		document.body.append(launch);
		const reader = document.createElement("section");
		reader.id = "nv-reader";
		reader.tabIndex = -1;
		reader.setAttribute("role", "dialog");
		reader.setAttribute("aria-modal", "true");
		reader.setAttribute("aria-label", "소설 뷰어");
		reader.innerHTML = "<div id=\"nv-scroll\"></div><div id=\"nv-menu\" hidden><div id=\"nv-info\"></div><nav aria-label=\"독서 메뉴\"></nav><div id=\"nv-settings\" hidden></div></div>";
		const viewport = reader.querySelector("#nv-scroll");
		const edge = (side) => {
			const point = document.createElement("span");
			point.setAttribute("aria-hidden", "true");
			point.style.cssText = "position:absolute;top:50%;width:0;height:0;pointer-events:none;" + side + ":0";
			reader.append(point);
			return point;
		};
		const leftEdge = edge("left");
		const rightEdge = edge("right");
		function readingPoint(event) {
			const left = leftEdge.getBoundingClientRect();
			const right = rightEdge.getBoundingClientRect();
			const width = Math.hypot(right.x - left.x, right.y - left.y);
			if (!width) return null;
			const ux = (right.x - left.x) / width;
			const uy = (right.y - left.y) / width;
			const dx = event.clientX - left.x;
			const dy = event.clientY - left.y;
			return {
				x: dx * ux + dy * uy,
				y: dy * ux - dx * uy,
				width
			};
		}
		const menu = reader.querySelector("#nv-menu");
		const settings = reader.querySelector("#nv-settings");
		const info = reader.querySelector("#nv-info");
		const link = (direction) => query(".theme-novel-nav a[rel~=\"" + direction + "\"]");
		const end = button("다음화 읽기", () => navigate("next"));
		end.id = "nv-end";
		viewport.append(end);
		const prevChapter = button("이전화", () => navigate("prev"));
		const nextChapter = button("다음화", () => navigate("next"));
		const prevPage = button("이전 쪽", () => page(-1));
		const nextPage = button("다음 쪽", () => page(1));
		const bookmark = button("책갈피", () => query(bookmarkSelector)?.click());
		const options = button("설정", () => {
			settings.hidden = !settings.hidden;
			options.setAttribute("aria-expanded", String(!settings.hidden));
		});
		options.setAttribute("aria-expanded", "false");
		const closeButton = button("닫기", close);
		reader.querySelector("nav").append(prevChapter, prevPage, nextPage, nextChapter, bookmark, options, closeButton);
		const fontLabel = document.createElement("span");
		const fontButton = (label, delta) => button(label, () => reflow(() => query("[data-theme-novel-font=\"" + delta + "\"]")?.click()));
		const bubbles = button("말풍선", () => reflow(() => query("[data-theme-novel-bubbles]")?.click()));
		settings.append(fontButton("글자 −", -1), fontLabel, fontButton("글자 +", 1), bubbles);
		for (const [name, title] of Object.entries({
			mode: "보기",
			nextTap: "탭 방향",
			theme: "테마",
			leading: "줄간격",
			width: "본문 폭"
		})) {
			const label = document.createElement("label");
			label.append(title + " ");
			const select = document.createElement("select");
			for (const [value, text] of choices[name]) select.add(new Option(text, value));
			select.value = prefs[name];
			select.addEventListener("change", () => reflow(() => {
				prefs[name] = select.value;
				applySettings();
				write("localStorage", "settings", prefs);
			}));
			label.append(select);
			settings.append(label);
		}
		let host, marker, pointer, saveTimer, wheelTime = -Infinity;
		let progress = 0;
		const clamp = (n) => Math.max(0, Math.min(1, Number(n) || 0));
		const range = () => Math.max(0, viewport.scrollHeight - viewport.clientHeight);
		const fraction = () => range() ? clamp(viewport.scrollTop / range()) : 0;
		const step = () => Math.max(1, viewport.clientHeight - Math.ceil(parseFloat(getComputedStyle(host).lineHeight) || 36));
		function applySettings() {
			reader.dataset.mode = prefs.mode;
			reader.dataset.theme = prefs.theme;
			reader.style.setProperty("--nv-leading", prefs.leading);
			reader.style.setProperty("--nv-width", prefs.width);
		}
		function reflow(change) {
			const at = fraction();
			change();
			viewport.scrollTop = at * range();
			refresh();
		}
		function refresh() {
			if (!host) return;
			const original = query(bookmarkSelector);
			bookmark.disabled = !original || original.disabled;
			bookmark.setAttribute("aria-pressed", String(original?.getAttribute("aria-pressed") === "true"));
			bookmark.setAttribute("aria-label", original?.getAttribute("aria-label") || "회차 책갈피");
			prevChapter.disabled = !link("prev");
			nextChapter.disabled = !link("next");
			end.hidden = nextChapter.disabled;
			prevPage.disabled = viewport.scrollTop < 1;
			nextPage.disabled = viewport.scrollTop >= range() - 1;
			const count = Math.ceil(range() / step()) + 1;
			const current = nextPage.disabled ? count : Math.min(count, Math.floor((viewport.scrollTop + 1) / step()) + 1);
			const position = prefs.mode === "page" ? current + " / " + count + "쪽" : Math.round(fraction() * 100) + "%";
			info.textContent = (query(".theme-novel-title")?.textContent.trim() || "") + " · " + position;
			fontLabel.textContent = query("[data-theme-novel-font-label]")?.textContent || "";
			const originalBubbles = query("[data-theme-novel-bubbles]");
			bubbles.hidden = !originalBubbles || originalBubbles.hidden;
			bubbles.textContent = originalBubbles?.textContent || "말풍선";
		}
		function showMenu(show) {
			menu.hidden = !show;
			if (!show) {
				settings.hidden = true;
				options.setAttribute("aria-expanded", "false");
				reader.focus({ preventScroll: true });
			}
			refresh();
		}
		function page(direction) {
			if (direction > 0 && viewport.scrollTop >= range() - 1 || direction < 0 && viewport.scrollTop < 1) {
				showMenu(true);
				return;
			}
			viewport.scrollTop += direction * step();
			refresh();
		}
		function remember() {
			if (host) write("localStorage", "position:" + episode, fraction());
		}
		function markEntry(active) {
			try {
				history.replaceState({
					...history.state,
					tokiNovelOpen: active
				}, "");
			} catch {}
		}
		function navigate(direction) {
			const target = link(direction);
			if (!target) return;
			remember();
			write("sessionStorage", "destination", new URL(target.href).pathname);
			location.assign(target.href);
		}
		const originalUI = new MutationObserver(refresh);
		const size = new ResizeObserver(() => {
			if (!host) return;
			viewport.scrollTop = progress * range();
			refresh();
		});
		function open(reason) {
			if (host || !query(ready)) return;
			host = query(ready);
			const rect = host.getBoundingClientRect();
			const readingOriginal = rect.top < 0 && rect.bottom > 0;
			const sourceFraction = clamp(-rect.top / Math.max(1, rect.height - innerHeight));
			const savedFraction = read("localStorage", "position:" + episode, 0);
			progress = reason === "next" ? 0 : readingOriginal && !reason ? sourceFraction : clamp(savedFraction);
			marker = document.createComment("novel viewer");
			host.before(marker);
			applySettings();
			launch.hidden = true;
			document.body.append(reader);
			viewport.prepend(host);
			end.hidden = !link("next");
			viewport.scrollTop = progress * range();
			markEntry(true);
			reader.focus({ preventScroll: true });
			showMenu(false);
			const wrap = marker.parentElement;
			originalUI.observe(wrap, {
				subtree: true,
				childList: true,
				characterData: true,
				attributes: true
			});
			size.observe(viewport);
			size.observe(host);
			refresh();
		}
		function close() {
			if (!host) return;
			const at = fraction();
			remember();
			clearTimeout(saveTimer);
			originalUI.disconnect();
			size.disconnect();
			marker.replaceWith(host);
			reader.remove();
			launch.hidden = false;
			const rect = host.getBoundingClientRect();
			window.scrollTo(0, scrollY + rect.top + at * Math.max(0, rect.height - innerHeight));
			host = null;
			markEntry(false);
			launch.focus({ preventScroll: true });
		}
		viewport.addEventListener("scroll", () => {
			if (!host) return;
			progress = fraction();
			refresh();
			clearTimeout(saveTimer);
			saveTimer = setTimeout(remember, 180);
		});
		viewport.addEventListener("wheel", (event) => {
			if (prefs.mode !== "page" || event.ctrlKey || !event.deltaY) return;
			event.preventDefault();
			if (event.timeStamp - wheelTime > 160) page(Math.sign(event.deltaY));
			wheelTime = event.timeStamp;
		}, { passive: false });
		viewport.addEventListener("pointerdown", (event) => {
			if (!event.isPrimary || event.button !== 0 || end.contains(event.target)) {
				pointer = null;
				return;
			}
			const point = readingPoint(event);
			pointer = point && {
				...point,
				id: event.pointerId,
				time: event.timeStamp
			};
		});
		window.addEventListener("resize", () => {
			pointer = null;
		});
		window.screen.orientation?.addEventListener("change", () => {
			pointer = null;
		});
		viewport.addEventListener("pointercancel", () => {
			pointer = null;
		});
		viewport.addEventListener("pointerup", (event) => {
			const start = pointer;
			pointer = null;
			if (!start || !event.isPrimary || document.getSelection()?.toString()) return;
			const point = readingPoint(event);
			if (!point || event.pointerId !== start.id || point.width !== start.width) return;
			const dx = point.x - start.x, dy = point.y - start.y;
			if (prefs.mode === "page" && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) page(dx < 0 ? 1 : -1);
			else if (Math.hypot(dx, dy) < 10 && event.timeStamp - start.time < 450) {
				const x = point.x / point.width;
				if (prefs.mode === "scroll" || x >= .4 && x <= .6) showMenu(menu.hidden);
				else page((x < .4 ? "left" : "right") === prefs.nextTap ? 1 : -1);
			}
		});
		window.addEventListener("keydown", (event) => {
			if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.("input, textarea, select, [contenteditable=true]")) return;
			const k = event.key.toLowerCase();
			if (k === "i" && !event.repeat) host ? close() : open();
			else if (!host) return;
			else if (k === "escape") {
				if (!settings.hidden) options.click();
				else close();
			} else if ([
				"j",
				"arrowright",
				"pagedown"
			].includes(k)) page(1);
			else if ([
				"k",
				"arrowleft",
				"pageup"
			].includes(k)) page(-1);
			else if (k === "l" || k === "h") navigate(k === "l" ? "next" : "prev");
			else if (k === "m") showMenu(menu.hidden);
			else if (k === "tab") {
				if (menu.hidden) showMenu(true);
				const controls = [...reader.querySelectorAll("button:not(:disabled),select")].filter((el) => el.getClientRects().length);
				controls[(controls.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1) + controls.length) % controls.length]?.focus();
			} else return;
			event.preventDefault();
		});
		window.addEventListener("pagehide", remember);
		function initialize() {
			if (!query(ready)) {
				launch.hidden = true;
				return;
			}
			waiting.disconnect();
			launch.hidden = false;
			if (read("sessionStorage", "destination", "") === episode) {
				write("sessionStorage", "destination", null);
				open("next");
			} else if (history.state?.tokiNovelOpen) open("restore");
		}
		const waiting = new MutationObserver(initialize);
		waiting.observe(document.body, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ["data-theme-novel-rendered"]
		});
		initialize();
	})();
})();
