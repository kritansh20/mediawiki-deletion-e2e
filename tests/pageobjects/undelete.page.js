import Page from 'wdio-mediawiki/Page.js';
import { waitForModuleState } from 'wdio-mediawiki/Util.js';
import { submitAndWaitForReload } from './navigation.js';

class UndeletePage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get content() {
		return $( '#mw-content-text' );
	}

	get prefix() {
		return $( 'input[name="prefix"]' );
	}

	get searchButton() {
		return $( '#searchUndelete' );
	}

	get searchResults() {
		return $$( '#undeleteResultsList li.undeleteResult' );
	}

	searchResult( title ) {
		return $( `//ul[@id="undeleteResultsList"]/li[contains(@class, "undeleteResult")][a[text()="${ title }"]]` );
	}

	get revisionRows() {
		return $$( 'ul.mw-undelete-revlist li' );
	}

	get revisionCheckboxes() {
		return $$( 'ul.mw-undelete-revlist input[type="checkbox"]' );
	}

	revisionCheckbox( timestamp ) {
		return $( `ul.mw-undelete-revlist input[name="ts${ timestamp }"]` );
	}

	revisionLink( timestamp ) {
		return $( `ul.mw-undelete-revlist a[href*="timestamp=${ timestamp }"]:not([href*="diff="])` );
	}

	get commentList() {
		return $( 'select[name="wpCommentList"]' );
	}

	get comment() {
		return $( 'input[name="wpComment"]' );
	}

	get undeleteTalk() {
		return $( 'input[name="undeletetalk"]' );
	}

	get undeleteTalkLabel() {
		return $( 'label[for="mw-undelete-undeletetalk"]' );
	}

	get submit() {
		return $( '#mw-undelete-submit' );
	}

	get invert() {
		return $( '#mw-undelete-invert' );
	}

	get revisionHeader() {
		return $( '.mw-undelete-revision' );
	}

	get revisionSource() {
		return $( 'textarea.mw-undelete-textarea' );
	}

	async open( target, query = {} ) {
		return super.openTitle( 'Special:Undelete', { target, ...query } );
	}

	async openSearch() {
		return super.openTitle( 'Special:Undelete' );
	}

	async search( prefix ) {
		await this.openSearch();
		await this.prefix.waitForDisplayed();
		await this.prefix.setValue( prefix );
		await submitAndWaitForReload( this.searchButton );
	}

	async waitForScripts() {
		await waitForModuleState( 'mediawiki.misc-authed-ooui' );
		await browser.waitUntil(
			async () => browser.execute( () => {
				const button = document.getElementById( 'mw-undelete-invert' );
				const events = button && $._data( button, 'events' );
				return Boolean( events && events.click );
			} ),
			{ timeoutMsg: 'undelete form scripts did not bind' }
		);
	}

	async invertSelection() {
		await this.waitForScripts();
		await this.invert.click();
	}

	async restore( target, { timestamps = [], comment, undeleteTalk = false } = {} ) {
		await this.open( target );
		await this.submit.waitForDisplayed();
		for ( const timestamp of timestamps ) {
			await this.revisionCheckbox( timestamp ).click();
		}
		if ( comment !== undefined ) {
			await this.comment.setValue( comment );
		}
		if ( undeleteTalk ) {
			await this.undeleteTalk.click();
		}
		await submitAndWaitForReload( this.submit );
	}
}

export default new UndeletePage();
