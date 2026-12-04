import { getTestString } from 'wdio-mediawiki/Util.js';

export function toMwTimestamp( isoTimestamp ) {
	return isoTimestamp.replace( /\D/g, '' ).slice( 0, 14 );
}

export async function createRevisions( apiClient, title, texts ) {
	const timestamps = [];
	for ( const text of texts ) {
		if ( timestamps.length ) {
			const previous = timestamps[ timestamps.length - 1 ];
			await browser.waitUntil(
				async () => toMwTimestamp( ( await apiClient.request( { action: 'query', curtimestamp: 1 } ) ).curtimestamp ) > previous,
				{ interval: 200, timeoutMsg: 'server clock did not advance' }
			);
		}
		const response = await apiClient.request( {
			action: 'edit',
			title,
			text,
			summary: `revision ${ timestamps.length + 1 }`,
			token: await apiClient.getEditToken()
		} );
		timestamps.push( toMwTimestamp( response.edit.newtimestamp ) );
	}
	return timestamps;
}

export async function pageInfo( apiClient, title ) {
	const response = await apiClient.request( {
		action: 'query',
		prop: 'info|revisions',
		rvprop: 'content|timestamp',
		rvslots: 'main',
		titles: title,
		formatversion: 2
	} );
	const page = response.query.pages[ 0 ];
	return {
		missing: Boolean( page.missing ),
		content: page.revisions ? page.revisions[ 0 ].slots.main.content : null
	};
}

export async function revisionCount( apiClient, title ) {
	const response = await apiClient.request( {
		action: 'query',
		prop: 'revisions',
		rvprop: 'ids',
		rvlimit: 'max',
		titles: title,
		formatversion: 2
	} );
	return ( response.query.pages[ 0 ].revisions || [] ).length;
}

export async function deletedTimestamps( apiClient, title ) {
	const response = await apiClient.request( {
		action: 'query',
		prop: 'deletedrevisions',
		drvprop: 'timestamp',
		drvlimit: 'max',
		titles: title,
		formatversion: 2
	} );
	return response.query.pages[ 0 ].deletedrevisions.map( ( revision ) => toMwTimestamp( revision.timestamp ) );
}

export async function deletePage( apiClient, title, { reason = 'e2e fixture deletion', deleteTalk = false } = {} ) {
	return apiClient.request( {
		action: 'delete',
		title,
		reason,
		...( deleteTalk && { deletetalk: 1 } ),
		token: await apiClient.getEditToken()
	} );
}

export async function createUser( apiClient ) {
	const username = getTestString( 'DeletionUser-' );
	const password = getTestString();
	await apiClient.createAccount( username, password );
	return { username, password };
}

export async function waitForBacklink( apiClient, target, linkingTitle ) {
	await browser.waitUntil( async () => {
		const response = await apiClient.request( {
			action: 'query',
			list: 'backlinks',
			bltitle: target,
			formatversion: 2
		} );
		return response.query.backlinks.some( ( link ) => link.title === linkingTitle );
	}, { timeoutMsg: 'link was never recorded' } );
}
