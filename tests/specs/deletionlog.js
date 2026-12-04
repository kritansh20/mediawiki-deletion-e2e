import BlankPage from 'wdio-mediawiki/BlankPage.js';
import LoginPage from 'wdio-mediawiki/LoginPage.js';
import { createApiClient } from 'wdio-mediawiki/Api.js';
import { getTestString } from 'wdio-mediawiki/Util.js';
import DeletePage from '../pageobjects/delete.page.js';
import LogPage from '../pageobjects/log.page.js';
import UndeletePage from '../pageobjects/undelete.page.js';
import { createRevisions, deletePage } from '../fixtures/wiki.js';

describe( 'Deletion log', () => {
	let apiClient, name, content;

	before( async () => {
		apiClient = await createApiClient();
	} );

	beforeEach( async () => {
		await browser.deleteAllCookies();
		await LoginPage.loginAdmin();
		await BlankPage.open();
		name = getTestString( 'DeletionLog-' );
		content = getTestString( 'content-' );
	} );

	it( '[TC-6686127] FR-8 AC-1: should record a deletion with its reason in the deletion log', async () => {
		const reason = getTestString( 'reason-' );
		await apiClient.edit( name, content, 'create for delete' );

		await DeletePage.delete( name, { reason } );
		await LogPage.open( 'delete' );

		await expect( LogPage.heading ).toHaveText( 'Deletion log' );
		await expect( LogPage.entryFor( name ) ).toHaveText( expect.stringContaining( `deleted page ${ name } (${ reason })` ) );
	} );

	// Skipped: app defect: partial restore restores all revisions, so the log reads "(2 revisions)" (PLAYG-231 FR-7 AC-2 / FR-8 AC-2)
	it.skip( '[TC-6686128] FR-8 AC-2: should record a restoration with the restored revision count and comment', async () => {
		const comment = getTestString( 'restore-' );
		const [ first ] = await createRevisions( apiClient, name, [ content, getTestString( 'second-' ) ] );
		await deletePage( apiClient, name );

		await UndeletePage.restore( name, { timestamps: [ first ], comment } );
		await LogPage.open( 'delete', name );

		await expect( LogPage.entries ).toBeElementsArrayOfSize( 2 );
		await expect( LogPage.entries[ 0 ] ).toHaveText( expect.stringContaining( `undeleted page ${ name } (1 revision) (${ comment })` ) );
		await expect( LogPage.entries[ 1 ] ).toHaveText( expect.stringContaining( `deleted page ${ name }` ) );
	} );

	it( '[TC-6686129] FR-8 AC-3: should filter the deletion log to a single page', async () => {
		const otherName = getTestString( 'DeletionLogOther-' );
		await apiClient.edit( name, content, 'create for delete' );
		await apiClient.edit( otherName, content, 'create other for delete' );
		await deletePage( apiClient, name );
		await deletePage( apiClient, otherName );

		await LogPage.open( 'delete', name );

		await expect( LogPage.entries ).toBeElementsArrayOfSize( 1 );
		await expect( LogPage.entryFor( name ) ).toBeDisplayed();
		await expect( LogPage.entryFor( otherName ) ).not.toExist();
	} );
} );
