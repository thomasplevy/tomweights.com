// Helpers for the /reviews/mockups/ previews: reviews grouped by year (and month), and year pages.
// Built from the real reviews collection, newest first.

const PAGE_SIZE = 25; // target size when a year has to be split
const MAX_PER_PAGE = 30; // a year with more reviews than this is split into several pages

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const yearOf = (review) => review.date.getUTCFullYear();

function summarize(reviews) {
	const counts = new Map();
	for (const review of reviews) counts.set(yearOf(review), (counts.get(yearOf(review)) ?? 0) + 1);
	return [...counts].map(([year, count]) => ({ year, count })).sort((a, b) => b.year - a.year);
}

// [{ year, count, months: [{ key: "2026-11", name: "November", reviews }] }], newest first.
function groupByYearAndMonth(reviews) {
	const years = [];
	for (const review of reviews) {
		const year = yearOf(review);
		const month = review.date.getUTCMonth();
		let y = years.find((entry) => entry.year === year);
		if (!y) years.push((y = { year, count: 0, months: [] }));
		y.count += 1;
		let m = y.months.find((entry) => entry.month === month);
		if (!m) y.months.push((m = { month, key: `${year}-${String(month + 1).padStart(2, "0")}`, name: MONTHS[month], reviews: [] }));
		m.reviews.push(review);
	}
	return years;
}

// One entry per page: a year's reviews, or a slice of them when the year is long.
function yearPages(reviews) {
	const years = summarize(reviews);
	const pages = [];
	years.forEach((summary, i) => {
		const inYear = reviews.filter((review) => yearOf(review) === summary.year);
		// Pages of about PAGE_SIZE, never more than MAX_PER_PAGE, and at least two once the year is too long for one.
		const total = inYear.length > MAX_PER_PAGE ? Math.max(2, Math.ceil(inYear.length / MAX_PER_PAGE), Math.round(inYear.length / PAGE_SIZE)) : 1;
		const size = Math.ceil(inYear.length / total);
		for (let n = 1; n <= total; n++) {
			pages.push({
				year: summary.year,
				count: summary.count,
				page: n,
				pages: total,
				path: n === 1 ? `${summary.year}/` : `${summary.year}/page/${n}/`,
				pagePaths: Array.from({ length: total }, (_, k) => (k === 0 ? `${summary.year}/` : `${summary.year}/page/${k + 1}/`)),
				reviews: inYear.slice((n - 1) * size, n * size),
				years,
				newerYear: years[i - 1]?.year,
				olderYear: years[i + 1]?.year,
			});
		}
	});
	return pages;
}

module.exports = function (eleventyConfig) {
	const sortedReviews = (api) => api.getFilteredByGlob("src/reviews/*.md").sort((a, b) => b.date - a.date);

	eleventyConfig.addCollection("reviewYearPages", (api) => yearPages(sortedReviews(api)));
	eleventyConfig.addCollection("reviewYears", (api) => summarize(sortedReviews(api)));

	eleventyConfig.addFilter("groupReviews", groupByYearAndMonth);

	// 2026-11-24 -> "Nov 24"
	eleventyConfig.addFilter("monthDay", (date) => `${MONTHS[date.getUTCMonth()].slice(0, 3)} ${date.getUTCDate()}`);
};

module.exports.yearPages = yearPages;
module.exports.groupByYearAndMonth = groupByYearAndMonth;
module.exports.PAGE_SIZE = PAGE_SIZE;
module.exports.MAX_PER_PAGE = MAX_PER_PAGE;
