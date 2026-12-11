# Site brief: giftletter project page

## Summary

giftletter turns a spreadsheet of donations into written acknowledgment letters that follow the IRS wording rules, in English, Spanish or both. It runs entirely in the browser with no account, no server and no cost, so a donor list never leaves the volunteer's computer.

## The problem

Most nonprofits are tiny and run on spreadsheets and volunteers, and one yearly chore has a hard rule attached.

- Nearly 60% of U.S. nonprofits are "very small", with annual budgets under $50,000. (Candid, May 2025: https://candid.org/blogs/data-insights-very-small-nonprofits-make-up-majority-us-nonprofits/)
- A donor cannot deduct a single gift of $250 or more without a written acknowledgment from the charity, and the IRS says the charity "must assist". The charity pays no penalty if it skips the letter, so the cost falls on the donor. (IRS Publication 1771, Rev. 11-2023: https://www.irs.gov/pub/irs-pdf/p1771.pdf)
- Starting with tax year 2026, people who do not itemize can deduct up to $1,000 of cash gifts ($2,000 for joint filers) and should keep written records from the charity. (IRS news release IR-2026-135, Nov. 10, 2026: https://www.irs.gov/newsroom/irs-reminder-permanent-charitable-contribution-deduction-begins-for-returns-filed-next-year-for-taxpayers-who-do-not-itemize)

## How it works

1. Open `index.html` and type the organization's name, address, signer and tax year.
2. Choose a CSV of gifts, or load the sample data. The page lists any rows it cannot use, with the spreadsheet line number.
3. Check the list of donors. Gifts of $250 or more are marked as needing a letter, and small gifts are never added together.
4. Print or save the letters as PDF, or download them as text for email and a tracking sheet for the treasurer.

## Screenshots

All three show the sample data, which is made up.

1. Gift list with the problem rows flagged: `docs/desktop-gifts-and-problems.png`
2. A letter preview with the IRS statements: `docs/desktop-letter-preview.png`
3. The same flow on a 390 px phone screen: `docs/mobile-letters.png`

More: `docs/desktop-letter-spanish.png`, `docs/mobile-letter-es.png`.

## Limitations

- It is not legal or tax advice, and it does not handle vehicle gifts, conservation easements, payroll pledges or unreimbursed expenses.
- It does not apply the IRS token and membership exceptions. If goods or services are listed, the letter always describes them.
- Payments over $75 that include goods or services need a written disclosure at the time of the gift. The page reminds users to send those letters then.
- The Spanish letter text is my own plain translation. The IRS gives its sample wording in English only. The page itself is in English.
- I did not find survey data on how many small nonprofits send late or incomplete acknowledgments. The case rests on the size of the sector and the IRS rule. The research notes say what I looked for and could not open.
- It has been tested in Chrome only. Tests cover the logic with `node --test`, and I have not had a nonprofit treasurer try it yet.
