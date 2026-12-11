# giftletter

Make written donation acknowledgment letters from a spreadsheet of gifts. It runs in a web browser, works offline and never uploads anything.

## Who it is for

Small nonprofits with a volunteer treasurer or one part-time staff member who keeps gifts in a spreadsheet and needs year-end letters. Letters can be in English, Spanish or both.

## How to use it in 3 steps

1. Open `index.html` in any browser by double-clicking it. Type your organization's details. Nothing needs to be installed.
2. Save your gift list as a CSV file and choose it. Columns needed are `donor_name`, `date` and `amount`. Use the "Download CSV template" button to see the optional ones, or try "Load sample data" first.
3. Check the problem list, then choose "Print or save as PDF" to print the letters or save them as a PDF. You can also download the letters as text for email and a tracking sheet with a blank "sent_on" column.

## What the letters say

Each letter follows the list of required contents in IRS Publication 1771 (Rev. 11-2023):

- the organization's name
- the amount of each cash gift and the date it was received
- a description, with no value, of each noncash gift
- a statement that no goods or services were provided, or else a description and good faith estimate of what was provided

A gift of $250 or more is marked as needing a letter. Smaller gifts are never added together to reach $250, which matches the IRS rule. You can choose one letter per donor for the year or one per gift. You can also turn off thank-you letters for gifts under $250.

## CSV columns

| column | needed | notes |
| --- | --- | --- |
| donor_name | yes | gifts with the same name are grouped on one letter |
| date | yes | `2026-12-31` or `12/31/2026`. A date like `31/12/2026` is read day first. A date like `4/5/2026` is read month first |
| amount | yes for cash | `250`, `250.00`, `$1,250.00` all work |
| address | no | printed on the letter |
| email | no | kept for your tracking sheet |
| type | no | leave blank for cash, or write `noncash` |
| description | noncash only | for example `a used oak crib`. The letter never prints a value |
| goods_description | no | what you gave back, for example `a cookbook`. Write it so it fits after "we provided" |
| goods_value | with goods_description | your good faith estimate in dollars |
| language | no | `en`, `es` or `both`. Wins over the page setting |

Spanish column names also work: `nombre`, `fecha`, `monto`, `direccion`, `correo`, `tipo`, `descripcion`, `idioma`. Files saved with semicolons or from Windows Excel are read too.

## What it does not do

- It does not give legal or tax advice. Ask your own tax adviser.
- It does not apply the IRS "token" or membership benefit exceptions. If you list goods or services, the letter describes them and shows the deductible amount. That is always acceptable but can be more than the rule needs.
- It does not cover vehicle gifts, conservation easements, payroll deduction pledges or unreimbursed volunteer expenses. Publication 1771 has separate rules for those.
- It does not send email, store donors, take payments or keep a history. Close the tab and the gift list is gone.
- A payment over $75 that comes with goods or services needs a written disclosure when you solicit or receive it. A year-end letter is too late for that. The page reminds you and suggests per-gift letters sent at the time.
- The Spanish text is a plain translation I wrote. The IRS gives its sample wording in English only. The page itself is in English.
- If your goods description or noncash description is in one language, it prints as typed in both. For bilingual letters, write it in both languages.

## Privacy notes

- All work happens in your browser tab. There are no network calls, no analytics and no cookies.
- Gift data is never saved. The only thing the page can remember is your organization's name and address, and only if you tick the box for it. That uses your browser's local storage on that computer.
- Downloaded files go to your Downloads folder. Delete them when you are done, since they contain donor names and addresses.
- Spreadsheet programs run a cell that starts with `=`, `+`, `-` or `@` as a formula. The files this page exports put a quote in front of such cells.

## Run the tests

```
node --test
```

Needs Node 20 or newer and no packages. The tests cover CSV reading, date and money parsing, the $250 and $75 lines, grouping and the exact wording of the required statements in both languages. A GitHub Actions workflow runs them on Node 20 and 22.

## Why this tool

The short version: the IRS rule is exact, the cost of getting it wrong falls on donors, and most nonprofits are tiny. The full notes with sources are in [RESEARCH.md](RESEARCH.md).

- Nearly 60% of U.S. nonprofits are "very small", with budgets under $50,000. [Candid, May 2025](https://candid.org/blogs/data-insights-very-small-nonprofits-make-up-majority-us-nonprofits/)
- Without a written acknowledgment a donor cannot deduct a single gift of $250 or more, and the charity "must assist". The charity itself pays no penalty. [IRS Publication 1771](https://www.irs.gov/pub/irs-pdf/p1771.pdf)
- From tax year 2026, people who do not itemize can deduct up to $1,000 of cash gifts ($2,000 joint) and should keep written records from the charity. [IRS IR-2026-135](https://www.irs.gov/newsroom/irs-reminder-permanent-charitable-contribution-deduction-begins-for-returns-filed-next-year-for-taxpayers-who-do-not-itemize)
- Practical advice on year-end statements: [TechSoup, Nov. 2021](https://blog.techsoup.org/en-us/posts/best-practices-in-sending-year-end-statements-to-donors)

## Code notes

The scripts in `js/` are plain scripts that add to `globalThis.GiftLetter`, and they do not use `import` and `export`. Chrome blocks ES module imports on `file://` pages, so module files would not load when someone double-clicks `index.html`. The tests import the same files for their side effect. If you serve the folder from a web server you can change them to modules.

The font is Libre Franklin, served from `fonts/`.

## License

MIT. Copyright (c) 2026 Jeffrey Adrian. See [LICENSE](LICENSE).
