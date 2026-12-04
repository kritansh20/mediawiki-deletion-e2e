import Page from 'wdio-mediawiki/Page.js';
import { submitAndWaitForReload } from './navigation.js';

class DeletePage extends Page {
	get heading() {
		return $( '#firstHeading' );
	}

	get content() {
		return $( '#mw-content-text' );
	}

	get form() {
		return $( '#deleteconfirm' );
	}

	get reasonList() {
		return $( 'select[name="wpDeleteReasonList"]' );
	}

	get reason() {
		return $( 'input[name="wpReason"]' );
	}

	get deleteTalk() {
		return $( 'input[name="wpDeleteTalk"]' );
	}

	get submit() {
		return $( 'button[name="wpConfirmB"]' );
	}

	get historyWarning() {
		return $( '.mw-delete-warning-revisions' );
	}

	get warnings() {
		return $$( '#mw-content-text .cdx-message--warning' );
	}

	get reasonListHandle() {
		return $( '#wpDeleteReasonList .oo-ui-dropdownWidget-handle' );
	}

	reasonOption( label ) {
		return $( `//div[contains(@class, "oo-ui-menuOptionWidget")][span[text()="${ label }"]]` );
	}

	async warningTexts() {
		return this.warnings.map( ( warning ) => warning.getText() );
	}

	get errorBox() {
		return $( '.mw-error-cannotdelete' );
	}

	async open( title ) {
		return super.openTitle( title, { action: 'delete' } );
	}

	async fillForm( { reasonList, reason, deleteTalk } = {} ) {
		await this.reason.waitForDisplayed();
		if ( reasonList !== undefined ) {
			await this.reasonListHandle.click();
			await this.reasonOption( reasonList ).click();
			await expect( this.reasonList ).toHaveValue( reasonList );
		}
		if ( reason !== undefined ) {
			await this.reason.setValue( reason );
		}
		if ( deleteTalk !== undefined && await this.deleteTalk.isSelected() !== deleteTalk ) {
			await this.deleteTalk.click();
		}
	}

	async confirm() {
		await submitAndWaitForReload( this.submit );
	}

	async delete( title, options = {} ) {
		await this.open( title );
		await this.fillForm( options );
		await this.confirm();
	}
}

export default new DeletePage();
