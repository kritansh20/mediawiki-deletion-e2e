# MW-DEL-1: Page deletion and undeletion for administrators

**Type:** Story
**Priority:** High
**Component:** Page tools
**Labels:** deletion, undelete, deletion-log
**PRD:** [PRD: MediaWiki page deletion and undeletion](https://browserstack.atlassian.net/wiki/spaces/AIA/pages/6788022667/PRD+MediaWiki+page+deletion+and+undeletion+Test+Companion+testbed)

## Summary

As an administrator, I want to delete a page with a reason, find it later in the deletion archive and restore all or some of its revisions, so that bad content can be removed safely and every removal can be undone and audited.

## Description

Administrators delete pages through `action=delete`, which asks for confirmation and a reason and can delete the talk page too. Deleted revisions go to an archive. `Special:Undelete` lets administrators search the archive, read archived revisions and restore every revision or only the ones they check. Every deletion and restoration is written to `Special:Log/delete`. Users without the right rights get a permission error on both screens.

Full requirements, edge cases and non-functional requirements are in the PRD.

## Acceptance criteria

1. **FR-1 AC-1** Given a page with 2 revisions, when an admin opens the delete action, then the heading is `Delete "<Page>"`, a warning says the page has a history with 2 revisions, the reason dropdown defaults to "Other reason" and the button reads "Delete page".
2. **FR-1 AC-2** Given a page with one author, when the form opens, then the additional reason is prefilled with `content was: "<content>", and the only contributor was "[[Special:Contributions/<User>|<User>]]" ([[User talk:<User>|talk]])`.
3. **FR-1 AC-3** Given no talk page exists, then no "Delete associated talk page" checkbox is shown; given it exists, then the checkbox is shown unchecked.
4. **FR-1 AC-4** Given another page links to the page, then the form warns "Other pages link to or transclude the page you are about to delete."
5. **FR-2 AC-1** Given the admin confirms, then the heading is "Action complete", the page reads `"<Page>" has been deleted. See deletion log for a record of recent deletions.` and the page no longer exists.
6. **FR-2 AC-2** Given a deleted page with 2 revisions, when it is viewed, then it shows the "This page does not exist." warning with the deletion log entry and the subtitle "View or undelete 2 deleted edits?".
7. **FR-2 AC-3** Given "Spam" is selected and additional reason X is typed, then the logged reason is `Spam: X`.
8. **FR-2 AC-4** Given the talk page box is left unchecked, then the talk page is kept with its content.
9. **FR-3 AC-1** Given the talk page box is checked, then the page reads `"<Page>" and "Talk:<Page>" have been deleted.` and both pages are gone.
10. **FR-4 AC-1** Given a user without the delete right, then the delete action shows "Permission error" and no form.
11. **FR-4 AC-2** Given a missing page, then the delete action shows `Cannot delete page "<Page>"`.
12. **FR-4 AC-3** Given the page is edited after the form was opened, then submitting deletes nothing and shows "The page you are deleting has been edited. Please reconfirm deletion."
13. **FR-5 AC-1** Given a deleted page with 2 revisions, when its title is searched on Special:Undelete, then a result reads `<Page> (2 revisions deleted)`.
14. **FR-5 AC-2** Given nothing matches, then the search reads "No matching pages found in the deletion archive."
15. **FR-6 AC-1** Given a deleted page, then Special:Undelete lists its revisions newest first, each with an unchecked checkbox.
16. **FR-6 AC-2** Given a revision link is opened, then "Deleted revision of <Page>" and the revision source are shown.
17. **FR-7 AC-1** Given no revision is checked, when "Undelete" is clicked, then all revisions are restored and the page reads "<Page> has been undeleted".
18. **FR-7 AC-2** Given only the older revision is checked, then only it is restored and the other stays archived.
19. **FR-7 AC-3** Given one revision is checked, when "Invert selection" is clicked, then the selection flips.
20. **FR-7 AC-4** Given the talk page was deleted too, then an unchecked "Undelete all revisions of the associated talk page" option is shown.
21. **FR-7 AC-5** Given no talk page was deleted, then no talk page option is shown.
22. **FR-8 AC-1** Given a deletion with reason R, then Special:Log/delete lists `deleted page <Page> (R)`.
23. **FR-8 AC-2** Given 1 of 2 revisions is restored with comment C, then the page's log shows `undeleted page <Page> (1 revision) (C)` above the deletion entry.
24. **FR-8 AC-3** Given two pages were deleted, when the log is filtered to one, then only its entry is listed.
25. **FR-9 AC-1** Given a user without the undelete right, then Special:Undelete shows "Permission error" and no revision list.

## Out of scope

Revision deletion, suppression, file deletion, watchlist side effects, and restoring the talk page through the undelete form (known issue, see PRD section 11).

## Definition of done

- Every acceptance criterion is covered by an E2E test named after it in `mediawiki-deletion-e2e`.
- The suite passes locally and on BrowserStack Automate (Chrome latest, Windows 11).
