import Page from 'wdio-mediawiki/Page.js';

class PermissionsErrorPage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get content() {
		return $( '#mw-content-text' );
	}
}

export default new PermissionsErrorPage();
