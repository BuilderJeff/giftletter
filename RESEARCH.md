# Research notes

I wrote these notes before building giftletter. I volunteered more than 90 hours as an ESL tutor at Neighbors Link in Mount Kisco, NY and I help run Wag Creek, my family's dog rescue. I wanted the evidence about what small community nonprofits need to choose the tool for me.

Search time was capped at about 30 minutes. I only cite pages I opened and read. Where a search result looked useful but I never opened the page, I say so at the bottom instead of citing it.

## The question

Small nonprofits with volunteers and very few staff keep running into the same kinds of paperwork. I weighed five candidates:

1. Volunteer hour tracking and service letters
2. Bilingual (English and Spanish) client intake
3. Grant impact reports from messy spreadsheets
4. Donation acknowledgment letters under the IRS $250 rule
5. Scheduling tutors with learners

## What I found

### Who these organizations are

- Candid reports that nearly 60% of U.S. nonprofits are "very small", meaning a 501(c)(3) with a Form 990-N filing requirement and an annual budget below $50,000 (Candid, "Data insights: Very small nonprofits make up a majority of U.S. nonprofits", May 1, 2025). https://candid.org/blogs/data-insights-very-small-nonprofits-make-up-majority-us-nonprofits/
- Jan Masaoka, citing Candid, writes that 69 percent of nonprofits have budgets under $50,000 and that most of those are all-volunteer organizations (Nonprofit Quarterly, June 10, 2025). Candid and Masaoka give different shares (about 60% and 69%) and I did not find out why. I use both only to support the point that most nonprofits are tiny. https://nonprofitquarterly.org/meet-the-hidden-majority-of-nonprofits-the-all-volunteer-organization/

What this means for a tool: the typical user has no database, no paid developer and no budget for software. A spreadsheet and a printer are the real baseline.

### Donation acknowledgments (candidate 4)

- IRS Publication 1771 (Rev. 11-2023) says a donor cannot deduct a single contribution of $250 or more without a contemporaneous written acknowledgment from the charity. The same page says "An organization that does not acknowledge a contribution incurs no penalty", so the cost lands on the donor, and "a charitable organization must assist a donor by providing" the statement. https://www.irs.gov/pub/irs-pdf/p1771.pdf
- The same publication lists exactly what the statement must contain: the organization's name, the amount of any cash gift, a description (not the value) of any noncash gift, a statement that no goods or services were provided if that is the case, or otherwise a description and good faith estimate of what was provided. It says letters, postcards and computer-generated forms are acceptable, and that one annual summary can cover several gifts. It says there are no IRS forms for it.
- Timing: the donor must have it by the earlier of the date they file or the due date of the return. The publication says charities typically send them by January 31 of the next year.
- Small gifts are not added up. The IRS Tax Tip "Gifts to Charity: Six Facts About Written Acknowledgements" says smaller contributions are not added together to reach $250. The IRS marks that page as historical, so I used Publication 1771 for the rule itself and the tip only as a plain-English second statement of it. https://www.irs.gov/node/52301
- Goods or services: a payment over $75 that is partly a gift needs a written disclosure statement. The example in the publication is a $100 payment for a $40 concert ticket. The penalty is $10 per contribution up to $5,000 per event or mailing. The disclosure has to come "in connection with either the solicitation or the receipt" of the payment, so it cannot wait for a year-end letter.
- The IRS page "Charitable contributions: written acknowledgments" repeats the list of required contents. https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments
- A new reason this matters in 2026: IRS news release IR-2026-135 (Nov. 10, 2026) says that beginning with tax year 2026, people who do not itemize may deduct up to $1,000 of qualifying cash gifts ($2,000 for joint filers), and should keep records such as "written communications from the charitable organization" showing the charity's name, the date and the amount. https://www.irs.gov/newsroom/irs-reminder-permanent-charitable-contribution-deduction-begins-for-returns-filed-next-year-for-taxpayers-who-do-not-itemize My inference, which I could not check against data: more donors who give under $250 will ask small charities for a record this winter.
- Practitioner advice stresses accuracy and timing. A TechSoup post by Virginia Davidson of Little Green Light (Nov. 23, 2021) says to include each gift's date and amount and the donor's annual total, to leave out the value of in-kind gifts, to proofread because typos "may cause your donors to question the accuracy of your records", and to print a few days early because of problems like printer jams. https://blog.techsoup.org/en-us/posts/best-practices-in-sending-year-end-statements-to-donors

### Volunteer hours and service letters (candidate 1)

- Independent Sector's value of volunteer time for 2025 is $36.14 an hour (announced April 21, 2026), built from Bureau of Labor Statistics wage data. https://independentsector.org/resource/value-of-volunteer-time/ Organizations use this number in grant reports, so a clean hours total has a dollar use.
- The Urban Institute brief by Mark Hager and Jeffrey Brudney (June 2004) lists "regular collection of volunteer numbers and hours" as one of nine volunteer management practices it studies. I could only read the abstract page. I did not get the adoption percentages. https://www.urban.org/research/publication/volunteer-management-practices-and-retention-volunteers
- I found no published rule for what a service-hour letter must say. Schools and scholarship programs each set their own. That makes it hard to build something that is correct for everyone.

### Bilingual intake, grant impact reports, scheduling (candidates 2, 3, 5)

I searched for each of these. I found vendor blog posts and a few survey summaries in search results, and I did not open a primary survey for any of them. I could not support a claim about how common the problem is, so I do not cite anything here.

## Why I picked donation acknowledgments

1. The rule is published, specific and checkable. Publication 1771 lists the required contents. A tool can be tested against that list line by line. I could not do the same for service letters, intake forms or impact reports, where no single official source exists.
2. The cost of getting it wrong falls on someone else. The charity pays no penalty, but a donor who has no acknowledgment cannot take the deduction. A small group that cares about its donors wants to get this right and often has no template.
3. The problem repeats every year with a hard date. Letters go out in January from a list of gifts that already lives in a spreadsheet. That is a good fit for "CSV in, letters out".
4. It works with no account and no server. A donor list is private. It never needs to leave the user's computer.
5. Bilingual intake and tutor scheduling are close to the work I did at Neighbors Link. I chose not to build them first because I could not find evidence to back a design decision. A bilingual option did carry over. Letters can be in English, Spanish or both, and a donor's language can be set per row.

## What I am not claiming

- I did not find a survey that measures how many small nonprofits send late or incomplete acknowledgments. The case for this tool rests on the size of the sector, the precision of the IRS rule and the 2026 change in who needs records. It does not rest on a measured failure rate.
- The Spanish wording is my own plain translation. The IRS publishes its sample wording in English only.
- Nothing here is legal or tax advice.

## Searches where I did not open the source

These came up in search results. I did not open them, so I do not cite them:

- The Urban Institute National Survey of Nonprofit Trends and Impacts (staffing and volunteer findings)
- NTEN's Tech Accelerate and data-use surveys, and the NTEN/Bridgespan material on AI
- A 2024 Sage survey on manual reporting burden
- The Fundraising Effectiveness Project quarterly reports on donor retention (secondary summaries only)
- AmeriCorps and Census volunteering data (the AmeriCorps page returned an error)
- Nonprofit Tech for Good reports (nothing relevant surfaced)
