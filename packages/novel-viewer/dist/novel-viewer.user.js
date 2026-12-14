// ==UserScript==
// @name         토끼 소설 뷰어
// @namespace    https://github.com/wkair/tampermonkey-scripts
// @version      261214000001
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
	function configureMenu(menu) {
		const nav = menu.querySelector("nav");
		const paths = {
			"이전화": "M12 6l-6 6 6 6 M19 6l-6 6 6 6",
			"이전 쪽": "M15 5l-7 7 7 7",
			"다음 쪽": "M9 5l7 7-7 7",
			"다음화": "M5 6l6 6-6 6 M12 6l6 6-6 6",
			"책갈피": "M6 4h12v17l-6-4-6 4z",
			"설정": "M4 7h7m4 0h5 M4 17h3m4 0h9 M11 4v6 M9 14v6",
			"뷰어 나가기": "M10 4H4v16h6 M9 12h12 M16 7l5 5-5 5",
			"메뉴 닫기": "M6 6l12 12 M18 6L6 18"
		};
		for (const button of nav.querySelectorAll("button")) {
			const label = button.textContent;
			button.title = label;
			if (!button.hasAttribute("aria-label")) button.setAttribute("aria-label", label);
			button.innerHTML = "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"" + paths[label] + "\"/></svg>";
		}
		const chapterTitle = document.createElement("span");
		chapterTitle.className = "nv-chapter-title";
		const chapterHeading = document.createElement("div");
		chapterHeading.className = "nv-chapter-heading";
		const chapterNumber = document.createElement("strong");
		chapterNumber.className = "nv-chapter-number";
		chapterHeading.append(chapterNumber, chapterTitle);
		menu.prepend(chapterHeading);
		const pageNumber = document.createElement("span");
		pageNumber.className = "nv-page-number";
		function updateHeader(position) {
			pageNumber.textContent = position;
			const title = document.querySelector(".theme-novel-title")?.textContent.trim() || "";
			const raw = document.querySelector("[data-theme-episode-bookmark]")?.dataset.bookmarkEpisodeNumber;
			const first = title.match(/^(?:제\s*)?(\d+)\s*화(?:\s*[·:]\s*|\s+|$)/);
			const last = title.match(/(?:^|\s*[·:]\s*|\s+)(?:제\s*)?(\d+)\s*화$/);
			const number = /^\d+$/.test(raw) ? raw : (last || first)?.[1];
			chapterNumber.hidden = !number;
			chapterNumber.textContent = number ? number + "화" : "";
			const match = [last, first].find((m) => m && m[1] === number);
			chapterTitle.textContent = match ? title.replace(match[0], "").trim() : title;
			chapterTitle.title = title;
		}
		nav.children[1].after(pageNumber);
		const topActions = document.createElement("nav");
		topActions.setAttribute("aria-label", "설정 및 메뉴 닫기");
		topActions.className = "nv-top-actions";
		topActions.append(nav.querySelector("[title=\"설정\"]"), nav.querySelector("[title=\"메뉴 닫기\"]"));
		nav.className = "nv-page-actions";
		menu.append(topActions);
		const panel = menu.querySelector("#nv-settings");
		const [decrease, value, increase] = panel.children;
		const fontRow = document.createElement("div");
		fontRow.className = "nv-setting-row";
		const caption = document.createElement("span");
		caption.id = "nv-font-caption";
		caption.textContent = "폰트 크기";
		const stepper = document.createElement("div");
		stepper.className = "nv-stepper";
		stepper.setAttribute("role", "group");
		stepper.setAttribute("aria-labelledby", caption.id);
		for (const [button, sign, name] of [[
			decrease,
			"−",
			"폰트 크기 줄이기"
		], [
			increase,
			"+",
			"폰트 크기 키우기"
		]]) {
			button.textContent = sign;
			button.setAttribute("aria-label", name);
			button.title = name;
		}
		value.setAttribute("aria-live", "polite");
		stepper.append(decrease, value, increase);
		fontRow.append(caption, stepper);
		panel.prepend(fontRow);
		return updateHeader;
	}
	var style_default = "#nv-launch,#nv-reader button,#nv-reader select{background:var(--nv-panel,#fff);min-height:44px;color:var(--nv-ink,#262724);cursor:pointer;border:1px solid #8888;border-radius:10px;padding:6px 12px;font:500 15px/1.3 system-ui,sans-serif}#nv-launch{right:16px;bottom:max(18px, env(safe-area-inset-bottom));z-index:99999;position:fixed;box-shadow:0 2px 12px #0002}#nv-reader{--nv-bg:#fff;--nv-panel:#fafafa;--nv-ink:#262724;z-index:2147483646;background:var(--nv-bg);color:var(--nv-ink);font:16px/1.5 system-ui,sans-serif;position:fixed;inset:0}#nv-reader[data-theme=paper]{--nv-bg:#f3ead6;--nv-panel:#fff5e1;--nv-ink:#382e21}#nv-reader[data-theme=dark]{--nv-bg:#191b1c;--nv-panel:#292c2d;--nv-ink:#e6e3dc}#nv-reader [hidden],#nv-launch[hidden]{display:none!important}#nv-scroll{inset:max(12px, env(safe-area-inset-top)) 0 max(12px, env(safe-area-inset-bottom));overscroll-behavior:contain;overflow-anchor:none;scrollbar-width:thin;position:absolute;overflow:auto}#nv-reader[data-mode=page] #nv-scroll{touch-action:pinch-zoom;overflow:hidden}#nv-reader[data-mode=page] #nv-scroll:after{content:\"\";height:var(--nv-tail,0px);display:block}#nv-reader .theme-novel-content{box-sizing:border-box;width:100%;max-width:var(--nv-width);min-height:0;color:var(--nv-ink);--theme-novel-text-color:var(--nv-ink);--novel-think-color:var(--nv-ink);line-height:var(--nv-leading);background:0 0;margin:auto;padding:6px clamp(16px,4vw,40px)}#nv-reader[data-theme=dark] .theme-novel-content{--theme-novel-link-color:#a9cfff}#nv-end{margin:16px auto 24px;display:block}#nv-menu nav,#nv-settings{flex-wrap:wrap;justify-content:center;align-items:center;gap:5px;display:flex}#nv-reader button:disabled{opacity:.45;cursor:default}#nv-reader button[aria-pressed=true]{background:var(--nv-ink);color:var(--nv-bg)}#nv-reader :focus-visible,#nv-launch:focus-visible{outline-offset:1px;outline:3px solid #528bc9}#nv-settings label{font:inherit;margin:0}#nv-reader #nv-menu{box-sizing:border-box;left:50%;bottom:max(12px,env(safe-area-inset-bottom));-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);background:#141820ed;border:1px solid #ffffff29;border-radius:20px;grid-template-columns:minmax(0,1fr) auto;width:max-content;max-width:calc(100% - 12px);padding:4px;display:grid;position:absolute;overflow:visible;transform:translate(-50%);box-shadow:0 5px 20px #10152235}#nv-reader #nv-menu[hidden]{display:none}#nv-menu .nv-page-actions{border-top:1px solid #ffffff20;grid-area:2/1/3/3}#nv-menu .nv-top-actions{grid-area:1/2;justify-self:end}#nv-menu .nv-chapter-heading{color:#f2f4fa;grid-area:1/1;align-self:center;align-items:center;gap:6px;min-width:0;max-width:24ch;margin-inline:10px 4px;font:600 14px/1.4 system-ui,sans-serif;display:flex}#nv-menu .nv-chapter-number{white-space:nowrap;color:#bed6f6;flex:none}#nv-menu .nv-chapter-title{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}#nv-menu nav{flex-wrap:nowrap;gap:0}#nv-reader #nv-menu nav button{box-sizing:border-box;color:#f2f4fa;background:0 0;border:0;border-radius:14px;place-items:center;width:clamp(32px,9.8vw,44px);height:44px;padding:0;display:grid}#nv-menu nav svg{fill:none;stroke:currentColor;stroke-width:1.8px;stroke-linecap:round;stroke-linejoin:round;width:18px;height:18px}#nv-menu nav button[aria-pressed]:before{display:none}#nv-reader #nv-menu nav button:is([aria-expanded=true],[aria-pressed=true]){color:#b7d7ff;background:#ffffff12}#nv-menu nav button[aria-pressed=true] svg{fill:currentColor}#nv-menu nav button:disabled{opacity:.3}.nv-page-number{color:#dce1eb;white-space:nowrap;font-variant-numeric:tabular-nums;padding:0 2px;font:550 12px/1 system-ui,sans-serif}#nv-menu #nv-settings{box-sizing:border-box;pointer-events:auto;background:var(--nv-panel);width:min(310px,100vw - 24px);max-height:calc(100dvh - 145px);color:var(--nv-ink);border:1px solid #8885;border-radius:16px;justify-content:start;gap:8px;padding:12px;position:absolute;bottom:calc(100% + 8px);left:50%;overflow:auto;transform:translate(-50%);box-shadow:0 4px 16px #0002}#nv-menu #nv-settings :is(label,.nv-setting-row){grid-template-columns:5.25rem minmax(0,1fr);align-items:center;gap:8px;width:100%;font-size:14px;display:grid}#nv-settings select{box-sizing:border-box;width:100%;min-width:0}.nv-stepper{text-align:center;border:1px solid #8888;border-radius:10px;grid-template-columns:44px 1fr 44px;align-items:center;display:grid}#nv-reader .nv-stepper button{background:0 0;border:0;padding:0;font-size:20px}.nv-stepper span{font-variant-numeric:tabular-nums}@media (hover:hover){#nv-reader #nv-menu nav button:not(:disabled):hover{background:#ffffff1c}}";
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
			nextTap: [
				["right", "오른쪽이 다음"],
				["left", "왼쪽이 다음"],
				["bottom", "아래쪽이 다음"],
				["top", "위쪽이 다음"]
			],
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
		reader.innerHTML = "<div id=\"nv-scroll\"></div><div id=\"nv-menu\" hidden><nav aria-label=\"독서 메뉴\"></nav><div id=\"nv-settings\" hidden></div></div>";
		const viewport = reader.querySelector("#nv-scroll");
		const edge = (side) => {
			const point = document.createElement("span");
			point.setAttribute("aria-hidden", "true");
			const middle = side === "top" || side === "bottom" ? "left" : "top";
			point.style.cssText = "position:absolute;width:0;height:0;pointer-events:none;";
			point.style[middle] = "50%";
			point.style[side] = "0";
			reader.append(point);
			return point;
		};
		const leftEdge = edge("left");
		const rightEdge = edge("right");
		const topEdge = edge("top");
		const bottomEdge = edge("bottom");
		function readingPoint(event, startEdge = leftEdge, endEdge = rightEdge) {
			const start = startEdge.getBoundingClientRect();
			const end = endEdge.getBoundingClientRect();
			const width = Math.hypot(end.x - start.x, end.y - start.y);
			if (!width) return null;
			const ux = (end.x - start.x) / width;
			const uy = (end.y - start.y) / width;
			const dx = event.clientX - start.x;
			const dy = event.clientY - start.y;
			return {
				x: dx * ux + dy * uy,
				y: dy * ux - dx * uy,
				width
			};
		}
		const menu = reader.querySelector("#nv-menu");
		const settings = reader.querySelector("#nv-settings");
		function link(direction) {
			const navLink = ".theme-novel-nav a[href]";
			const explicit = query(navLink + "[rel~=\"" + direction + "\"]");
			if (explicit || direction !== "prev") return explicit;
			return Array.from(document.querySelectorAll(navLink)).find((anchor) => anchor.textContent.trim() === "이전화");
		}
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
		const exitViewer = button("뷰어 나가기", close);
		const closeMenu = button("메뉴 닫기", () => showMenu(false));
		reader.querySelector("nav").append(prevChapter, prevPage, nextPage, nextChapter, bookmark, exitViewer, options, closeMenu);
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
		const updateHeader = configureMenu(menu);
		let host, marker, pointer, saveTimer, wheelTime = -Infinity;
		let progress = 0;
		const clamp = (n) => Math.max(0, Math.min(1, Number(n) || 0));
		const range = () => Math.max(0, viewport.scrollHeight - viewport.clientHeight);
		const fraction = () => range() ? clamp(viewport.scrollTop / range()) : 0;
		const step = () => Math.max(1, viewport.clientHeight - Math.ceil(parseFloat(getComputedStyle(host).lineHeight) || 36));
		function restoreLayout(at) {
			end.hidden = prefs.mode === "page" || !link("next");
			if (prefs.mode === "page") {
				const stride = step();
				const overflow = Math.max(0, host.offsetHeight - viewport.clientHeight);
				const turns = Math.ceil(overflow / stride);
				viewport.style.setProperty("--nv-tail", turns * stride - overflow + "px");
				viewport.scrollTop = Math.round(at * turns) * stride;
			} else viewport.scrollTop = at * range();
			progress = fraction();
		}
		function applySettings() {
			reader.dataset.mode = prefs.mode;
			reader.dataset.theme = prefs.theme;
			reader.style.setProperty("--nv-leading", prefs.leading);
			reader.style.setProperty("--nv-width", prefs.width);
		}
		function reflow(change) {
			const at = fraction();
			change();
			restoreLayout(at);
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
			end.hidden = prefs.mode === "page" || nextChapter.disabled;
			prevPage.disabled = viewport.scrollTop < 1;
			const atEnd = viewport.scrollTop >= range() - 1;
			nextPage.disabled = atEnd && (prefs.mode !== "page" || nextChapter.disabled);
			const count = Math.ceil(range() / step()) + 1;
			const current = atEnd ? count : Math.min(count, Math.floor((viewport.scrollTop + 1) / step()) + 1);
			const position = prefs.mode === "page" ? current + " / " + count : Math.round(fraction() * 100) + "%";
			updateHeader(position);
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
			if (direction > 0 && viewport.scrollTop >= range() - 1) {
				if (prefs.mode === "page" && link("next")) navigate("next");
				else showMenu(true);
				return;
			}
			if (direction < 0 && viewport.scrollTop < 1) {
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
			restoreLayout(progress);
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
			restoreLayout(progress);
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
				const tap = prefs.nextTap === "top" || prefs.nextTap === "bottom" ? readingPoint(event, topEdge, bottomEdge) : point;
				if (!tap) return;
				const position = tap.x / tap.width;
				if (prefs.mode === "scroll" || position >= .4 && position <= .6) showMenu(menu.hidden);
				else {
					const forwardAtStart = prefs.nextTap === "left" || prefs.nextTap === "top";
					page(position < .4 === forwardAtStart ? 1 : -1);
				}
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
