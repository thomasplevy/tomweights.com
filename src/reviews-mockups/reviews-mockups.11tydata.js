// Preview pages for a new layout of the reviews list. Not indexed, not in the sitemap, not in any collection or feed.
module.exports = {
	layout: "layouts/reviews-mockup.njk",
	noindex: true,
	excludeFromSitemap: true,
	eleventyExcludeFromCollections: true,
};
