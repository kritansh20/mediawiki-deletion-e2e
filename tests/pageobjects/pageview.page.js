import Page from 'wdio-mediawiki/Page.js';

class PageViewPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get displayedContent() {
		return $( '#mw-content-text .mw-parser-output' );
	}

	get missingPageNotice() {
		return $( '.noarticletext' );
	}

	get deletedPageWarning() {
		return $( '.mw-warning-with-logexcerpt' );
	}

	get deletionLogEntries() {
		return $$( '.mw-warning-with-logexcerpt li.mw-logline-delete' );
	}

	get undeleteSubtitle() {
		return $( '.mw-undelete-subtitle' );
	}

	get undeleteSubtitleLink() {
		return $( '.mw-undelete-subtitle a[href*="Special:Undelete"]' );
	}

	async open( title, query = {} ) {
		return super.openTitle( title, query );
	}
}

export default new PageViewPage();
