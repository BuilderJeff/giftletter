// Sample data. Every name, address and amount here is made up for the demo.
// The same CSV is saved in sample/sample-gifts.csv so you can open it in a spreadsheet.

(function () {
  "use strict";

  const NS = (globalThis.GiftLetter = globalThis.GiftLetter || {});

  const SAMPLE_ORG = {
    name: "Sample Animal Rescue",
    address: "1 Example Road\nExampleville, NY 00000",
    ein: "00-0000000",
    signer: "Pat Sample",
    title: "Treasurer",
  };

  const SAMPLE_CSV = `donor_name,address,email,date,amount,type,description,goods_description,goods_value,language
Jordan Example,"100 Sample St, Exampleville NY 00000",jordan@example.invalid,2026-03-14,300,cash,,,,en
Jordan Example,"100 Sample St, Exampleville NY 00000",jordan@example.invalid,2026-11-02,75,cash,,,,en
Marisol Ejemplo,"22 Calle Muestra, Exampleville NY 00000",marisol@example.invalid,2026-05-06,350,cash,,una cena de recaudación de fondos,60,es
Sam Placeholder,"7 Demo Road, Exampleville NY 00000",,2026-03-15,,noncash,Used oak dog crate and two blankets,,,en
Riley Testcase,"9 Fixture Ave, Exampleville NY 00000",riley@example.invalid,2026-09-20,100,cash,,an auction event ticket (un boleto para la subasta),40,both
Dana Demo,"15 Mock Lane, Exampleville NY 00000",,2026-12-01,25,cash,,,,
Dana Demo,"15 Mock Lane, Exampleville NY 00000",,2026-12-20,225,cash,,,,
Casey Boundary,"3 Edge Court, Exampleville NY 00000",,2026-06-30,250.00,cash,,,,en
Taylor Lastyear,"8 Old Year Dr, Exampleville NY 00000",,2025-12-28,500,cash,,,,en
Quinn Badrow,"1 Typo St, Exampleville NY 00000",,13/45/2026,40,cash,,,,en
Robin Nodescription,"4 Gap Way, Exampleville NY 00000",,2026-08-08,,noncash,,,,en
`;

  Object.assign(NS, { SAMPLE_ORG, SAMPLE_CSV });
})();
