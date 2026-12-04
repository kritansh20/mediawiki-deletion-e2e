import BlankPage from 'wdio-mediawiki/BlankPage.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import DeletePage from '../pageobjects/delete.page.js';
import LogPage from '../pageobjects/log.page.js';
import PageViewPage from '../pageobjects/pageview.page.js';
import PermissionsErrorPage from '../pageobjects/permissions.page.js';
import { createRevisions, createUser, deletePage, pageInfo, waitForBacklink } from '../fixtures/wiki.js';

describe( 'Page deletion', () => {
	let apiClient, name, content;

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async () => {
		await browser.deleteAllCookies();
		await LoginPage.loginAdmin();
		await BlankPage.open();
		name = getTestString( 'Deletion-' );
		content = getTestString( 'content-' );
	} );

	it( '[TC-6686105] FR-1 AC-1: should show the delete confirmation form with the revision count warning', async () => {
		await createRevisions( apiClient, name, [ content, getTestString( 'second-' ) ] );

		await DeletePage.open( name );

		await expect( DeletePage.heading ).toHaveText( `Delete "${ name }"` );
		await expect( DeletePage.historyWarning ).toHaveText(
			expect.stringContaining( 'The page you are about to delete has a history with 2 revisions' )
		);
		await expect( DeletePage.reasonList ).toHaveValue( 'other' );
		await expect( DeletePage.submit ).toHaveText( 'Delete page' );
	} );

	it( '[TC-6686106] FR-1 AC-2: should prefill the reason with the page content and its sole contributor', async () => {
		const admin = browser.options.capabilities[ 'mw:user' ];
		await apiClient.edit( name, content, 'create for delete' );

		await DeletePage.open( name );

		await expect( DeletePage.reason ).toHaveValue(
			`content was: "${ content }", and the only contributor was "[[Special:Contributions/${ admin }|${ admin }]]" ([[User talk:${ admin }|talk]])`
		);
	} );

	it( '[TC-6686107] FR-1 AC-3: should offer the delete talk page option only when the talk page exists', async () => {
		await apiClient.edit( name, content, 'create for delete' );

		await DeletePage.open( name );
		await expect( DeletePage.reason ).toBeDisplayed();
		await expect( DeletePage.deleteTalk ).not.toExist();

		await apiClient.edit( `Talk:${ name }`, getTestString( 'talk-' ), 'create talk' );
		await DeletePage.open( name );
		await expect( DeletePage.deleteTalk ).toExist();
		await expect( DeletePage.deleteTalk ).not.toBeSelected();
	} );

	it( '[TC-6686108] FR-1 AC-4: should warn when other pages link to the page being deleted', async () => {
		const linkingName = getTestString( 'DeletionLinking-' );
		await apiClient.edit( name, content, 'create link target' );
		await apiClient.edit( linkingName, `[[${ name }]]`, 'create linking page' );
		await waitForBacklink( apiClient, name, linkingName );

		await DeletePage.open( name );

		expect( await DeletePage.warningTexts() ).toContainEqual(
			expect.stringContaining( 'Other pages link to or transclude the page you are about to delete.' )
		);
	} );

	it( '[TC-6686109] FR-2 AC-1: should delete a page and point to the deletion log', async () => {
		await apiClient.edit( name, content, 'create for delete' );

		await DeletePage.delete( name, { reason: getTestString( 'reason-' ) } );

		await expect( DeletePage.heading ).toHaveText( 'Action complete' );
		await expect( DeletePage.content ).toHaveText(
			expect.stringContaining( `"${ name }" has been deleted. See deletion log for a record of recent deletions.` )
		);
		expect( ( await pageInfo( apiClient, name ) ).missing ).toBe( true );
	} );

	it( '[TC-6686110] FR-2 AC-2: should show the deletion notice and undelete link when a deleted page is viewed', async () => {
		const reason = getTestString( 'reason-' );
		await createRevisions( apiClient, name, [ content, getTestString( 'second-' ) ] );
		await deletePage( apiClient, name, { reason } );

		await PageViewPage.open( name );

		await expect( PageViewPage.missingPageNotice ).toBeDisplayed();
		await expect( PageViewPage.deletedPageWarning ).toHaveText( expect.stringContaining( 'This page does not exist.' ) );
		await expect( PageViewPage.deletionLogEntries[ 0 ] ).toHaveText( expect.stringContaining( `deleted page ${ name } (${ reason })` ) );
		await expect( PageViewPage.undeleteSubtitle ).toHaveText( expect.stringContaining( 'View or undelete 2 deleted edits?' ) );
	} );

	// Skipped: app defect: logged reason is "<extra>: Spam" instead of "Spam: <extra>" (PLAYG-231 FR-2 AC-3)
	it.skip( '[TC-6686111] FR-2 AC-3: should combine the selected reason with the additional reason', async () => {
		const extra = getTestString( 'extra-' );
		await apiClient.edit( name, content, 'create for delete' );

		await DeletePage.delete( name, { reasonList: 'Spam', reason: extra } );
		await expect( DeletePage.heading ).toHaveText( 'Action complete' );

		await LogPage.open( 'delete', name );
		await expect( LogPage.entryFor( name ) ).toHaveText( expect.stringContaining( `deleted page ${ name } (Spam: ${ extra })` ) );
	} );

	it( '[TC-6686113] FR-2 AC-4: should keep the talk page when the delete talk page option is left unchecked', async () => {
		const talkContent = getTestString( 'talk-' );
		await apiClient.edit( name, content, 'create for delete' );
		await apiClient.edit( `Talk:${ name }`, talkContent, 'create talk' );

		await DeletePage.delete( name, { reason: getTestString( 'reason-' ), deleteTalk: false } );

		await expect( DeletePage.content ).toHaveText( expect.stringContaining( `"${ name }" has been deleted.` ) );
		expect( ( await pageInfo( apiClient, name ) ).missing ).toBe( true );
		expect( await pageInfo( apiClient, `Talk:${ name }` ) ).toEqual( { missing: false, content: talkContent } );
	} );

	// Skipped: app defect: checking "Delete associated talk page" does not delete the talk page and the message omits Talk:<Page> (PLAYG-231 FR-3 AC-1)
	it.skip( '[TC-6686114] FR-3 AC-1: should delete the page and its talk page together when requested', async () => {
		await apiClient.edit( name, content, 'create for delete' );
		await apiClient.edit( `Talk:${ name }`, getTestString( 'talk-' ), 'create talk' );

		await DeletePage.delete( name, { reason: getTestString( 'reason-' ), deleteTalk: true } );

		await expect( DeletePage.content ).toHaveText(
			expect.stringContaining( `"${ name }" and "Talk:${ name }" have been deleted.` )
		);
		expect( ( await pageInfo( apiClient, name ) ).missing ).toBe( true );
		expect( ( await pageInfo( apiClient, `Talk:${ name }` ) ).missing ).toBe( true );
	} );

	it( '[TC-6686115] FR-4 AC-1: should refuse the delete action to a user without the delete right', async () => {
		const user = await createUser( apiClient );
		await apiClient.edit( name, content, 'create for delete' );
		await browser.deleteAllCookies();
		await LoginPage.login( user.username, user.password );

		await DeletePage.open( name );

		await expect( PermissionsErrorPage.heading ).toHaveText( 'Permission error' );
		await expect( PermissionsErrorPage.content ).toHaveText( expect.stringContaining( 'You do not have permission to delete this page' ) );
		await expect( DeletePage.form ).not.toExist();
		expect( ( await pageInfo( apiClient, name ) ).missing ).toBe( false );
	} );

	it( '[TC-6686116] FR-4 AC-2: should report that a page which does not exist cannot be deleted', async () => {
		await DeletePage.open( name );

		await expect( DeletePage.heading ).toHaveText( `Cannot delete page "${ name }"` );
		await expect( DeletePage.errorBox ).toHaveText( expect.stringContaining( `The page or file "${ name }" could not be deleted.` ) );
		await expect( DeletePage.form ).not.toExist();
	} );

	it( '[TC-6686117] FR-4 AC-3: should ask to reconfirm when the page is edited after the form was opened', async () => {
		const newContent = getTestString( 'edited-' );
		await apiClient.edit( name, content, 'create for delete' );

		await DeletePage.open( name );
		await DeletePage.fillForm( { reason: getTestString( 'reason-' ) } );
		await apiClient.edit( name, newContent, 'edit while deleting' );
		await DeletePage.confirm();

		await expect( DeletePage.heading ).toHaveText( `Delete "${ name }"` );
		expect( await DeletePage.warningTexts() ).toContain( 'The page you are deleting has been edited. Please reconfirm deletion.' );
		expect( await pageInfo( apiClient, name ) ).toEqual( { missing: false, content: newContent } );
	} );
} );
