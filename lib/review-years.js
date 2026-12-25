// Reviews by year: one page per year at /reviews/<year>/, split into pages when a year is long.
// The newest year is also the front page, /reviews/. Built from the reviews collection, newest first.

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
//   path       where the page is built, below /reviews/ ("2025/" or "2025/page/2/")
//   href       the address links should use. The newest year's first page is /reviews/ itself.
//   canonical  set on the newest year's first page: it is built at /reviews/ (reviews.njk), and /reviews/<year>/ redirects there
function yearPages(reviews) {
	const years = summarize(reviews);
	const newest = years[0]?.year;
	const hrefFor = (year, n = 1) => {
		if (year === newest && n === 1) return "/reviews/";
		return n === 1 ? `/reviews/${year}/` : `/reviews/${year}/page/${n}/`;
	};
	const chips = years.map((y) => ({ ...y, href: hrefFor(y.year) }));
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
				canonical: summary.year === newest && n === 1 ? "/reviews/" : "",
				pageLinks: Array.from({ length: total }, (_, k) => hrefFor(summary.year, k + 1)),
				reviews: inYear.slice((n - 1) * size, n * size),
				// The whole year, so a rating filter can show every match even when the year is split into pages.
				yearReviews: inYear,
				ratingCounts: [5, 4, 3, 2, 1].map((rating) => ({
					rating,
					count: inYear.filter((review) => Number(review.data.rating) === rating).length,
				})),
				years: chips,
				newerYear: i > 0 ? { year: years[i - 1].year, href: hrefFor(years[i - 1].year) } : null,
				olderYear: i < years.length - 1 ? { year: years[i + 1].year, href: hrefFor(years[i + 1].year) } : null,
			});
		}
	});
	return pages;
}

module.exports = function (eleventyConfig) {
	const pagesFor = (api) => yearPages(api.getFilteredByGlob("src/reviews/*.md").sort((a, b) => b.date - a.date));

	// Every page, the front page first.
	eleventyConfig.addCollection("reviewYearPages", pagesFor);
	// The pages built at /reviews/<year>/...: everything except the front page.
	eleventyConfig.addCollection("reviewYearListPages", (api) => pagesFor(api).filter((pg) => !pg.canonical));
	// The front page again, so /reviews/<newest year>/ can send people to /reviews/.
	eleventyConfig.addCollection("reviewNewestYear", (api) => pagesFor(api).filter((pg) => pg.canonical));

	// A review's year, grouped the same way as the year pages.
	eleventyConfig.addFilter("reviewYear", (date) => new Date(date).getUTCFullYear());

	// The year archive a review belongs to: /reviews/ for the newest year, /reviews/<year>/ for older ones.
	eleventyConfig.addFilter("reviewYearUrl", (date, reviews) => {
		const year = new Date(date).getUTCFullYear();
		const newest = summarize(reviews ?? [])[0]?.year;
		return newest === undefined || year === newest ? "/reviews/" : `/reviews/${year}/`;
	});

	eleventyConfig.addFilter("groupReviews", groupByYearAndMonth);

	// 2026-11-24 -> "Nov 24"
	eleventyConfig.addFilter("monthDay", (date) => `${MONTHS[date.getUTCMonth()].slice(0, 3)} ${date.getUTCDate()}`);
};

module.exports.yearPages = yearPages;
module.exports.groupByYearAndMonth = groupByYearAndMonth;
module.exports.PAGE_SIZE = PAGE_SIZE;
module.exports.MAX_PER_PAGE = MAX_PER_PAGE;
