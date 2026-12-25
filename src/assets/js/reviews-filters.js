// Year and rating dropdowns on the reviews pages.
//
// Without this script the dropdowns are <details> elements with links: the year links work, and the
// rating links only change the address. With it, the dropdowns behave like listboxes (arrow keys,
// Escape, click outside), and the rating filter shows every matching review of the year, across pages.
(function () {
	const bar = document.querySelector("[data-reviews-filters]");
	if (!bar) return;

	const dropdowns = Array.from(bar.querySelectorAll("[data-dropdown]"));
	bar.classList.add("is-ready");

	function optionsOf(dd) {
		return Array.from(dd.querySelectorAll("a.dropdown__option"));
	}

	function setOpen(dd, open, focusOption) {
		// One menu at a time.
		if (open) dropdowns.forEach((other) => other !== dd && (other.open = false));
		dd.open = open;
		const button = dd.querySelector(".dropdown__button");
		button.setAttribute("aria-expanded", String(open));
		if (open && focusOption) {
			const options = optionsOf(dd);
			const current = options.find((o) => o.hasAttribute("aria-current")) || options[0];
			if (current) focus(dd, current);
		}
	}

	function focus(dd, option) {
		optionsOf(dd).forEach((o) => o.classList.toggle("is-active", o === option));
		option.focus();
	}

	function move(dd, step) {
		const options = optionsOf(dd);
		if (!options.length) return;
		const i = options.indexOf(document.activeElement);
		const next = i < 0 ? (step > 0 ? 0 : options.length - 1) : (i + step + options.length) % options.length;
		focus(dd, options[next]);
	}

	dropdowns.forEach((dd) => {
		const button = dd.querySelector(".dropdown__button");
		const menu = dd.querySelector(".dropdown__menu");
		button.setAttribute("aria-haspopup", "listbox");
		button.setAttribute("aria-expanded", String(dd.open));
		menu.setAttribute("role", "listbox");
		menu.setAttribute("aria-labelledby", button.id);
		dd.querySelectorAll(".dropdown__item").forEach((li) => {
			li.setAttribute("role", "none");
			const option = li.querySelector(".dropdown__option");
			option.setAttribute("role", "option");
			option.setAttribute("aria-selected", String(option.hasAttribute("aria-current")));
			if (option.matches("a")) option.setAttribute("tabindex", "-1");
		});

		button.addEventListener("click", (event) => {
			event.preventDefault();
			setOpen(dd, !dd.open, false);
		});

		button.addEventListener("keydown", (event) => {
			if (event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				setOpen(dd, true, false);
				const options = optionsOf(dd);
				const selected = options.find((o) => o.hasAttribute("aria-current"));
				if (selected) focus(dd, selected);
				else focus(dd, event.key === "ArrowDown" ? options[0] : options[options.length - 1]);
			} else if (event.key === "Escape" && dd.open) {
				event.preventDefault();
				setOpen(dd, false);
			}
		});

		menu.addEventListener("keydown", (event) => {
			const options = optionsOf(dd);
			if (event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				move(dd, event.key === "ArrowDown" ? 1 : -1);
			} else if (event.key === "Home") {
				event.preventDefault();
				focus(dd, options[0]);
			} else if (event.key === "End") {
				event.preventDefault();
				focus(dd, options[options.length - 1]);
			} else if (event.key === "Escape") {
				event.preventDefault();
				setOpen(dd, false);
				button.focus();
			} else if (event.key === "Tab") {
				setOpen(dd, false);
			} else if ((event.key === "Enter" || event.key === " ") && document.activeElement.matches("a.dropdown__option")) {
				event.preventDefault();
				document.activeElement.click();
			}
		});
	});

	document.addEventListener("click", (event) => {
		dropdowns.forEach((dd) => {
			if (dd.open && !dd.contains(event.target)) setOpen(dd, false);
		});
	});

	// ---------- rating filter ----------

	const ratingDropdown = bar.querySelector('[data-dropdown="rating"]');
	const yearDropdown = bar.querySelector('[data-dropdown="year"]');
	const pageView = document.querySelector("[data-page-view]");
	const yearView = document.querySelector("[data-year-view]") || pageView;
	const empty = document.querySelector("[data-filter-empty]");
	const summary = document.querySelector("[data-year-summary]");
	const status = document.querySelector("[data-filter-status]");
	const year = bar.dataset.year;
	const total = Number(bar.dataset.count);
	const defaultSummary = summary ? summary.innerHTML : "";
	const yearLinks = yearDropdown ? Array.from(yearDropdown.querySelectorAll("a.dropdown__option")) : [];
	const yearHrefs = yearLinks.map((a) => a.getAttribute("href"));
	const pagerLinks = Array.from(document.querySelectorAll('.year-pager[aria-label="Other years"] a'));
	const pagerHrefs = pagerLinks.map((a) => a.getAttribute("href"));

	function stars(n) {
		return `${n} star${n === 1 ? "" : "s"}`;
	}

	function readRating() {
		const value = Number(new URLSearchParams(location.search).get("rating"));
		return Number.isInteger(value) && value >= 1 && value <= 5 ? value : 0;
	}

	function withRating(href, rating) {
		const url = new URL(href, location.href);
		if (rating) url.searchParams.set("rating", String(rating));
		else url.searchParams.delete("rating");
		return url.pathname + url.search;
	}

	function apply(rating) {
		const filtered = rating > 0;
		let shown = 0;

		if (filtered) {
			yearView.querySelectorAll(".tl-month").forEach((month) => {
				let visible = 0;
				month.querySelectorAll(".tl-entry").forEach((entry) => {
					const match = Number(entry.dataset.rating) === rating;
					entry.hidden = !match;
					if (match) visible += 1;
				});
				month.hidden = visible === 0;
				shown += visible;
			});
		} else {
			yearView.querySelectorAll("[hidden]").forEach((el) => (el.hidden = false));
		}

		if (yearView === pageView) {
			// A year on one page: filter the timeline in place.
			pageView.hidden = filtered && shown === 0;
		} else {
			pageView.hidden = filtered;
			yearView.hidden = !filtered || shown === 0;
		}

		if (empty) {
			empty.hidden = !(filtered && shown === 0);
			empty.textContent = filtered && shown === 0 ? `No ${rating}-star reviews in ${year}.` : "";
		}
		if (summary) {
			summary.innerHTML = filtered ? `${shown} of ${total} review${total === 1 ? "" : "s"} &middot; ${stars(rating)}` : defaultSummary;
		}
		if (status) status.textContent = filtered ? `${shown} of ${total} reviews in ${year}, ${stars(rating)}` : "";

		if (ratingDropdown) {
			ratingDropdown.classList.toggle("is-filtered", filtered);
			const value = ratingDropdown.querySelector("[data-dropdown-value]");
			const chosen = ratingDropdown.querySelector(`.dropdown__item[data-rating="${rating}"] .dropdown__option`);
			if (value && chosen) value.textContent = chosen.textContent.replace(/\u2713/g, "").trim().replace(/\s+/g, " ");
			ratingDropdown.querySelectorAll(".dropdown__option[role='option']").forEach((o) => {
				const on = Number(o.dataset.rating) === rating;
				o.setAttribute("aria-selected", String(on));
				if (on) o.setAttribute("aria-current", "true");
				else o.removeAttribute("aria-current");
				const check = o.querySelector(".dropdown__check");
				if (check) check.textContent = on ? "\u2713" : "";
			});
		}

		// Keep the rating when moving to another year.
		yearLinks.forEach((a, i) => a.setAttribute("href", withRating(yearHrefs[i], rating)));
		pagerLinks.forEach((a, i) => a.setAttribute("href", withRating(pagerHrefs[i], rating)));
	}

	function setRating(rating) {
		const url = new URL(location.href);
		if (rating) url.searchParams.set("rating", String(rating));
		else url.searchParams.delete("rating");
		history.replaceState(history.state, "", url.pathname + url.search + url.hash);
		apply(rating);
	}

	if (ratingDropdown) {
		ratingDropdown.addEventListener("click", (event) => {
			const option = event.target.closest("a.dropdown__option");
			if (!option) return;
			event.preventDefault();
			setRating(Number(option.dataset.rating) || 0);
			setOpen(ratingDropdown, false);
			ratingDropdown.querySelector(".dropdown__button").focus();
		});
	}

	window.addEventListener("popstate", () => apply(readRating()));

	apply(readRating());
})();
