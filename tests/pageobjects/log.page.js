import Page from 'wdio-mediawiki/Page.js';

class LogPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get entries() {
		return $$( 'ul.mw-logevent-loglines li' );
	}

	get emptyNotice() {
		return $( '.mw-warning-logempty' );
	}

	entryFor( title ) {
		return $( `//ul[contains(@class, "mw-logevent-loglines")]/li[.//a[text()="${ title }"]]` );
	}

	async open( type, page ) {
		const query = page ? { page } : {};
		return super.openTitle( `Special:Log/${ type }`, query );
	}
}

export default new LogPage();
