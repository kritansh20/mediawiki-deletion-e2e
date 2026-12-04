import BlankPage from 'wdio-mediawiki/BlankPage.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import PermissionsErrorPage from '../pageobjects/permissions.page.js';
import UndeletePage from '../pageobjects/undelete.page.js';
import { createRevisions, createUser, deletePage, deletedTimestamps, pageInfo, revisionCount } from '../fixtures/wiki.js';

describe( 'Page undeletion', () => {
	let apiClient, name, firstContent, secondContent;

	async function createDeletedPage( { withTalk = false } = {} ) {
		const timestamps = await createRevisions( apiClient, name, [ firstContent, secondContent ] );
		if ( withTalk ) {
			await apiClient.edit( `Talk:${ name }`, getTestString( 'talk-' ), 'create talk' );
		}
		await deletePage( apiClient, name, { deleteTalk: withTalk } );
		return timestamps;
	}

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async () => {
		await browser.deleteAllCookies();
		await LoginPage.loginAdmin();
		await BlankPage.open();
		name = getTestString( 'Undeletion-' );
		firstContent = getTestString( 'first-' );
		secondContent = getTestString( 'second-' );
	} );

	it( 'FR-5 AC-1: should find a deleted page by title prefix with its deleted revision count TC-6686118', async () => {
		await createDeletedPage();

		await UndeletePage.search( name );

		await expect( UndeletePage.heading ).toHaveText( 'Search deleted pages' );
		await expect( UndeletePage.searchResult( name ) ).toHaveText( `${ name } (2 revisions deleted)` );
	} );

	it( 'FR-5 AC-2: should report when no deleted page matches the search TC-6686119', async () => {
		await UndeletePage.search( getTestString( 'NeverDeleted-' ) );

		await expect( UndeletePage.content ).toHaveText( expect.stringContaining( 'No matching pages found in the deletion archive.' ) );
		await expect( UndeletePage.searchResults ).toBeElementsArrayOfSize( 0 );
	} );

	it( 'FR-6 AC-1: should list every deleted revision newest first with an unchecked checkbox TC-6686120', async () => {
		const [ first, second ] = await createDeletedPage();

		await UndeletePage.open( name );

		await expect( UndeletePage.heading ).toHaveText( 'View and undelete deleted pages' );
		expect( await UndeletePage.revisionCheckboxes.map( ( checkbox ) => checkbox.getAttribute( 'name' ) ) )
			.toEqual( [ `ts${ first }`, `ts${ second }` ] );
		expect( await UndeletePage.revisionCheckboxes.map( ( checkbox ) => checkbox.isSelected() ) )
			.toEqual( [ false, false ] );
	} );

	it( 'FR-6 AC-2: should show the source of a deleted revision TC-6686121', async () => {
		const [ first ] = await createDeletedPage();

		await UndeletePage.open( name );
		await UndeletePage.revisionLink( first ).click();

		await expect( UndeletePage.revisionHeader ).toHaveText( expect.stringContaining( `Deleted revision of ${ name }` ) );
		await expect( UndeletePage.revisionSource ).toHaveValue( firstContent );
	} );

	it( 'FR-7 AC-1: should restore every revision when no revision is selected TC-6686122', async () => {
		await createDeletedPage();

		await UndeletePage.restore( name, { comment: getTestString( 'restore-' ) } );

		await expect( UndeletePage.content ).toHaveText( expect.stringContaining( `${ name } has been undeleted` ) );
		expect( await pageInfo( apiClient, name ) ).toEqual( { missing: false, content: secondContent } );
		expect( await revisionCount( apiClient, name ) ).toBe( 2 );
	} );

	it( 'FR-7 AC-2: should restore only the selected revision and keep the rest archived TC-6686123', async () => {
		const [ first, second ] = await createDeletedPage();

		await UndeletePage.restore( name, { timestamps: [ first ] } );

		await expect( UndeletePage.content ).toHaveText( expect.stringContaining( `${ name } has been undeleted` ) );
		expect( await pageInfo( apiClient, name ) ).toEqual( { missing: false, content: firstContent } );
		expect( await revisionCount( apiClient, name ) ).toBe( 1 );
		await UndeletePage.open( name );
		await expect( UndeletePage.revisionCheckboxes ).toBeElementsArrayOfSize( 1 );
		await expect( UndeletePage.revisionCheckbox( second ) ).toExist();
	} );

	it( 'FR-7 AC-3: should invert the revision selection TC-6686124', async () => {
		await apiClient.edit( name, firstContent, 'first revision' );
		await apiClient.edit( name, secondContent, 'second revision' );
		await deletePage( apiClient, name );
		const [ second, first ] = await deletedTimestamps( apiClient, name );

		await UndeletePage.open( name );
		await UndeletePage.revisionCheckbox( second ).click();
		await UndeletePage.invertSelection();

		await expect( UndeletePage.revisionCheckbox( second ) ).not.toBeSelected();
		await expect( UndeletePage.revisionCheckbox( first ) ).toBeSelected();
	} );

	it( 'FR-7 AC-4: should offer an unchecked talk page option when the talk page was deleted too TC-6686125', async () => {
		await createDeletedPage( { withTalk: true } );

		await UndeletePage.open( name );

		await expect( UndeletePage.undeleteTalk ).toExist();
		await expect( UndeletePage.undeleteTalk ).not.toBeSelected();
		await expect( UndeletePage.undeleteTalkLabel ).toHaveText( 'Undelete all revisions of the associated talk page' );
	} );

	it( 'FR-7 AC-5: should not offer the talk page option when no talk page was deleted TC-6686126', async () => {
		await createDeletedPage();

		await UndeletePage.open( name );

		await expect( UndeletePage.submit ).toBeDisplayed();
		await expect( UndeletePage.undeleteTalk ).not.toExist();
	} );

	it( 'FR-9 AC-1: should refuse Special:Undelete to a user without the undelete right TC-6686130', async () => {
		const user = await createUser( apiClient );
		await createDeletedPage();
		await browser.deleteAllCookies();
		await LoginPage.login( user.username, user.password );

		await UndeletePage.open( name );

		await expect( PermissionsErrorPage.heading ).toHaveText( 'Permission error' );
		await expect( UndeletePage.submit ).not.toExist();
		await expect( UndeletePage.revisionCheckboxes ).toBeElementsArrayOfSize( 0 );
	} );
} );
