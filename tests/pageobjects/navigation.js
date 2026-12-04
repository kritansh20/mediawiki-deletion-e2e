export async function submitAndWaitForReload( button ) {
	await browser.execute( () => {
		window.e2ePreviousDocument = true;
	} );
	await button.scrollIntoView();
	await button.click();
	await browser.waitUntil(
		async () => browser.execute( () => !window.e2ePreviousDocument && document.readyState === 'complete' ),
		{ timeoutMsg: 'form submission did not load a new page' }
	);
}
