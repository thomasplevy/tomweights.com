// Mockup B: filter the timeline by year without leaving the page.
// Without this script every year stays visible and the chips are plain anchor links to each year.
(function () {
	const nav = document.querySelector("[data-year-filter]");
	if (!nav) return;

	const links = Array.from(nav.querySelectorAll("a[data-year]"));
	const sections = Array.from(document.querySelectorAll("[data-year-section]"));
	const status = document.querySelector("[data-filter-status]");
	const known = links.map((a) => a.dataset.year);

	function apply(year, announce) {
		let shown = 0;
		for (const section of sections) {
			const show = year === "all" || section.dataset.yearSection === year;
			section.hidden = !show;
			if (show) shown += section.querySelectorAll(".tl-entry").length;
		}
		for (const link of links) {
			if (link.dataset.year === year) link.setAttribute("aria-current", "true");
			else link.removeAttribute("aria-current");
		}
		if (announce && status) {
			status.textContent = year === "all" ? `Showing all ${shown} reviews` : `Showing ${shown} reviews from ${year}`;
		}
	}

	function fromHash() {
		const m = location.hash.match(/^#(?:year-)?(\d{4})$/);
		return m && known.includes(m[1]) ? m[1] : "all";
	}

	for (const link of links) {
		link.addEventListener("click", function (event) {
			event.preventDefault();
			const year = link.dataset.year;
			apply(year, true);
			history.replaceState(null, "", year === "all" ? location.pathname : `#year-${year}`);
		});
	}

	window.addEventListener("hashchange", function () {
		apply(fromHash(), true);
	});

	apply(fromHash(), false);
})();
