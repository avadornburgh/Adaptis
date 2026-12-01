/**
 * Fictional sample content used by the seed script.
 * District, schools, pacing guide, NY Next Generation standards, and assignments
 * with answer keys. Every item is tagged to exactly one standard.
 */

export const DISTRICT = { id: "LCSD", name: "Lakeview Central School District", state: "NY" };

export const SCHOOLS = [
  { id: "LMS", name: "Lakeview Middle School" },
  { id: "HRMS", name: "Harbor Ridge Middle School" }, // second school so the district roll-up has data
];

/** Teachers and their class periods. `off` nudges a class's simulated skill level. */
export const TEACHERS = [
  { id: "rivera", schoolId: "LMS", name: "Ms. Rivera", prefix: "R",
    periods: [{ p: 1, n: 27, off: 0.02 }, { p: 2, n: 29, off: 0.07 }, { p: 3, n: 28, off: -0.035 }, { p: 5, n: 26, off: 0.012 }] },
  { id: "okafor", schoolId: "LMS", name: "Mr. Okafor", prefix: "K",
    periods: [{ p: 4, n: 26, off: -0.01 }, { p: 6, n: 25, off: 0 }, { p: 7, n: 27, off: 0.02 }] },
  { id: "lindqvist", schoolId: "HRMS", name: "Ms. Lindqvist", prefix: "L",
    periods: [{ p: 1, n: 25, off: 0.03 }, { p: 2, n: 26, off: 0.01 }, { p: 4, n: 24, off: 0.04 }] },
  { id: "haddad", schoolId: "HRMS", name: "Mr. Haddad", prefix: "H",
    periods: [{ p: 3, n: 25, off: 0 }, { p: 5, n: 26, off: 0.02 }, { p: 6, n: 25, off: -0.01 }] },
];

/** The teacher the demo is built around. */
export const DEMO_TEACHER = "rivera";

export const UNITS = [
  { number: 1, name: "Ratios & Rates", weeks: "1 to 6", dates: "Sep 8 – Oct 16" },
  { number: 2, name: "Dividing Fractions", weeks: "7 to 10", dates: "Oct 19 – Nov 13" },
  { number: 3, name: "Expressions & Equations", weeks: "11 to 16", dates: "Nov 16 – Jan 15" },
  { number: 4, name: "Area & Volume", weeks: "17 to 21", dates: "Jan 19 – Feb 26" },
];
export const CURRENT_UNIT = 1;

export const STANDARDS = [
  { id: "NY-6.RP.1", unit: 1, name: "Ratio language", description: "Understand the concept of a ratio and use ratio language to describe a relationship between two quantities." },
  { id: "NY-6.RP.2", unit: 1, name: "Unit rates", description: "Understand the concept of a unit rate a/b associated with a ratio a:b, and use rate language." },
  { id: "NY-6.RP.3a", unit: 1, name: "Ratio tables", description: "Make tables of equivalent ratios, find missing values, and plot pairs of values on the coordinate plane." },
  { id: "NY-6.RP.3b", unit: 1, name: "Rate problems", description: "Solve unit rate problems, including unit pricing and constant speed." },
  { id: "NY-6.RP.3c", unit: 1, name: "Percent of a quantity", description: "Find a percent of a quantity as a rate per 100; solve problems involving finding the whole, given a part and the percent." },
  { id: "NY-6.NS.1", unit: 2, name: "Dividing fractions", description: "Interpret and compute quotients of fractions, and solve word problems involving division of fractions." },
  { id: "NY-6.NS.3", unit: 2, name: "Decimal operations", description: "Fluently add, subtract, multiply, and divide multi-digit decimals using a standard algorithm." },
  { id: "NY-6.EE.2", unit: 3, name: "Writing expressions", description: "Write, read, and evaluate expressions in which letters stand for numbers." },
  { id: "NY-6.EE.3", unit: 3, name: "Equivalent expressions", description: "Apply the properties of operations to generate equivalent expressions." },
  { id: "NY-6.EE.7", unit: 3, name: "One-step equations", description: "Solve real-world and mathematical problems by writing and solving equations of the form x + p = q and px = q." },
  { id: "NY-6.G.1", unit: 4, name: "Area of polygons", description: "Find the area of triangles, special quadrilaterals, and polygons by composing or decomposing shapes." },
  { id: "NY-6.G.2", unit: 4, name: "Volume of prisms", description: "Find the volume of a right rectangular prism with fractional edge lengths." },
];

export type SampleItem = { q: string; key: string; std: string; wrong: [string, string][] };
export type SampleAssignment = { code: string; title: string; date: string; week: string; items: SampleItem[] };

/** Six assignments already graded across the first three weeks of Unit 1. */
export const ASSIGNMENTS: SampleAssignment[] = [
  { code: "A1", title: "Ratio Language Warm-up", date: "2026-09-23", week: "2026-09-21", items: [
    { q: "A class has 12 girls and 15 boys. Write the ratio of girls to boys.", key: "12:15", std: "NY-6.RP.1", wrong: [["15:12", "Reversed the order of the ratio"], ["12:27", "Used part-to-whole instead of part-to-part"]] },
    { q: "Write the ratio of boys to all students.", key: "15:27", std: "NY-6.RP.1", wrong: [["15:12", "Compared boys to girls, not to the whole class"]] },
    { q: "A recipe uses 3 cups of flour for every 2 cups of sugar. Ratio of sugar to flour?", key: "2:3", std: "NY-6.RP.1", wrong: [["3:2", "Reversed the order of the ratio"]] },
    { q: "A zoo has 8 lions and 6 tigers. Describe the ratio of lions to tigers in words.", key: "4 lions for every 3 tigers", std: "NY-6.RP.1", wrong: [["8 lions and 6 tigers", "Restated the counts without ratio language"]] },
    { q: "The ratio of wins to losses is 7:3. If the team won 7 games, how many games were played?", key: "10", std: "NY-6.RP.1", wrong: [["7", "Gave wins instead of total games"], ["4", "Subtracted instead of adding"]] },
  ] },
  { code: "A2", title: "Equivalent Ratios & Tables", date: "2026-09-28", week: "2026-09-28", items: [
    { q: "Complete the ratio: 2:5 = 4:___", key: "10", std: "NY-6.RP.3a", wrong: [["7", "Added 2 instead of doubling"]] },
    { q: "Complete the ratio: 3:4 = ___:20", key: "15", std: "NY-6.RP.3a", wrong: [["19", "Added 16 instead of multiplying by 5"]] },
    { q: "Are 6:9 and 8:12 equivalent ratios?", key: "Yes", std: "NY-6.RP.3a", wrong: [["No", "Did not simplify both ratios to 2:3"]] },
    { q: "Lemonade uses 2 scoops of mix for 3 cups of water. How many scoops for 12 cups?", key: "8", std: "NY-6.RP.3a", wrong: [["11", "Added 9 to both quantities"], ["18", "Multiplied 12 by the wrong factor"]] },
    { q: "The points (2, 5) and (4, 10) are on a ratio graph. Name the next point.", key: "(6, 15)", std: "NY-6.RP.3a", wrong: [["(6, 12)", "Added 2 to both coordinates"]] },
    { q: "5 apples cost $3. Use a ratio table to find the cost of 20 apples.", key: "$12", std: "NY-6.RP.3a", wrong: [["$18", "Added 15 instead of scaling by 4"]] },
  ] },
  { code: "A3", title: "Unit Rates", date: "2026-10-01", week: "2026-09-28", items: [
    { q: "4 notebooks cost $12. What is the price per notebook?", key: "$3", std: "NY-6.RP.2", wrong: [["$48", "Multiplied instead of divided"]] },
    { q: "A car travels 150 miles in 3 hours. What is its speed in miles per hour?", key: "50 mph", std: "NY-6.RP.2", wrong: [["450 mph", "Multiplied instead of divided"]] },
    { q: "A recipe uses 8 cups of water for 2 cups of rice. Water per cup of rice?", key: "4 cups", std: "NY-6.RP.2", wrong: [["1/4 cup", "Inverted the rate"]] },
    { q: "Write the unit rate for the ratio 3:4.", key: "3/4", std: "NY-6.RP.2", wrong: [["4/3", "Inverted the rate"]] },
    { q: "Which is the better buy: 6 pens for $9 or 10 pens for $14?", key: "10 for $14", std: "NY-6.RP.2", wrong: [["6 for $9", "Compared totals, not unit prices"]] },
  ] },
  { code: "A4", title: "Rate Problems", date: "2026-10-05", week: "2026-10-05", items: [
    { q: "A printer prints 45 pages in 3 minutes. How many pages in 10 minutes?", key: "150", std: "NY-6.RP.3b", wrong: [["135", "Multiplied 45 by 3"], ["55", "Added 10 to 45"]] },
    { q: "Maria runs 2 miles in 18 minutes. How long to run 5 miles at that pace?", key: "45 min", std: "NY-6.RP.3b", wrong: [["90 min", "Multiplied 18 by 5"]] },
    { q: "Sam earns $56 for 7 hours of work. How much for 12 hours?", key: "$96", std: "NY-6.RP.3b", wrong: [["$61", "Added 5 to $56"]] },
    { q: "A car goes 87 miles on 3 gallons. How far on 10 gallons?", key: "290 miles", std: "NY-6.RP.3b", wrong: [["870 miles", "Multiplied 87 by 10"]] },
    { q: "Leo mows 4 lawns in 6 hours. How many lawns in 15 hours?", key: "10", std: "NY-6.RP.3b", wrong: [["13", "Added 9 to both quantities"]] },
  ] },
  { code: "A5", title: "Percent of a Quantity", date: "2026-10-08", week: "2026-10-05", items: [
    { q: "What is 25% of 80?", key: "20", std: "NY-6.RP.3c", wrong: [["320", "Divided 80 by 0.25"]] },
    { q: "30% of what number is 12?", key: "40", std: "NY-6.RP.3c", wrong: [["3.6", "Multiplied 12 by 30% instead of finding the whole"]] },
    { q: "Write 3/5 as a percent.", key: "60%", std: "NY-6.RP.3c", wrong: [["35%", "Wrote the digits side by side"]] },
    { q: "A $60 jacket is 15% off. How much is the discount?", key: "$9", std: "NY-6.RP.3c", wrong: [["$51", "Gave the sale price instead of the discount"]] },
    { q: "Kim got 18 out of 24 correct. What percent is that?", key: "75%", std: "NY-6.RP.3c", wrong: [["18%", "Used the count as the percent"]] },
    { q: "40% of a class of 30 students bring lunch. How many students?", key: "12", std: "NY-6.RP.3c", wrong: [["18", "Found 60% instead of 40%"]] },
  ] },
  { code: "A6", title: "Ratios & Rates Quiz", date: "2026-10-14", week: "2026-10-12", items: [
    { q: "There are 9 cats and 6 dogs. Write the ratio of dogs to cats in simplest form.", key: "2:3", std: "NY-6.RP.1", wrong: [["3:2", "Reversed the order of the ratio"]] },
    { q: "For every 5 students there is 1 teacher. Ratio of teachers to students?", key: "1:5", std: "NY-6.RP.1", wrong: [["5:1", "Reversed the order of the ratio"]] },
    { q: "$15 for 5 pounds of apples. Price per pound?", key: "$3", std: "NY-6.RP.2", wrong: [["$75", "Multiplied instead of divided"]] },
    { q: "A snail moves 12 feet in 4 minutes. Feet per minute?", key: "3", std: "NY-6.RP.2", wrong: [["1/3", "Inverted the rate"]] },
    { q: "Complete the ratio table: 4:6 = 10:___", key: "15", std: "NY-6.RP.3a", wrong: [["12", "Added 6 to both quantities"]] },
    { q: "Complete the ratio table: 3:7 = 12:___", key: "28", std: "NY-6.RP.3a", wrong: [["16", "Added 9 to both quantities"]] },
    { q: "A pump moves 20 gallons in 5 minutes. Gallons in 12 minutes?", key: "48", std: "NY-6.RP.3b", wrong: [["60", "Multiplied 5 by 12"]] },
    { q: "A bike goes 36 miles in 3 hours. How far in 5 hours?", key: "60 miles", std: "NY-6.RP.3b", wrong: [["38 miles", "Added 2 to 36"]] },
    { q: "What is 15% of 60?", key: "9", std: "NY-6.RP.3c", wrong: [["4", "Divided 60 by 15"], ["51", "Subtracted 15% from 60"]] },
    { q: "18 is 25% of what number?", key: "72", std: "NY-6.RP.3c", wrong: [["4.5", "Multiplied 18 by 25% instead of finding the whole"]] },
  ] },
];

/** Tonight's exit ticket: printed but not yet graded. Used for the live scan demo. */
export const EXIT_TICKET: SampleAssignment = {
  code: "A7", title: "Exit Ticket 7: Percent & Rates", date: "2026-10-15", week: "2026-10-12", items: [
    { q: "What is 20% of 45?", key: "9", std: "NY-6.RP.3c", wrong: [["90", "Divided 45 by 0.5"], ["2.25", "Divided 45 by 20"]] },
    { q: "12 is 30% of what number?", key: "40", std: "NY-6.RP.3c", wrong: [["3.6", "Multiplied 12 by 30% instead of finding the whole"], ["36", "Multiplied 12 by 3"]] },
    { q: "A faucet fills 3 gallons in 4 minutes. How many gallons in 20 minutes?", key: "15", std: "NY-6.RP.3b", wrong: [["60", "Multiplied 3 by 20"], ["19", "Added 16 to both quantities"]] },
    { q: "A train goes 210 miles in 3 hours. How far does it go in 5 hours?", key: "350 miles", std: "NY-6.RP.3b", wrong: [["630 miles", "Multiplied 210 by 3"], ["212 miles", "Added 2 to 210"]] },
  ] };

/**
 * The three sample scans in /public/samples, written by students in Rivera's Period 3.
 * Used when no API key is set (stored results) and to label the files.
 */
export const SAMPLE_SCANS = [
  { file: "scan-jordan-bailey.png", studentId: "R301", answers: ["2.25", "40", "15", "350 miles"], messyItem: 2 },
  { file: "scan-amaya-torres.png", studentId: "R302", answers: ["9", "40", "15", "350 miles"], messyItem: null },
  { file: "scan-liam-chen.png", studentId: "R303", answers: ["90", "3.6", "15", "630 mi"], messyItem: null },
] as const;

export const FIRST_NAMES = ["Aaliyah","Aiden","Amara","Ben","Brianna","Caleb","Camila","Carter","Chloe","Daniel","Destiny","Diego","Elena","Elijah","Emma","Ethan","Fatima","Gabriel","Grace","Hailey","Hassan","Isaac","Isabella","Jace","Jasmine","Jayden","Kai","Kayla","Leah","Lucas","Lucia","Malik","Maya","Mason","Mia","Nadia","Noah","Nora","Omar","Olivia","Owen","Priya","Quinn","Riley","Rosa","Ryan","Sofia","Samir","Talia","Tyler","Uma","Victor","Wyatt","Ximena","Yusuf","Zara","Zoe","Mateo","Ava","Levi"];
export const LAST_NAMES = ["Adams","Alvarez","Brooks","Campbell","Carter","Castillo","Cole","Diaz","Dixon","Evans","Fischer","Flores","Foster","Garcia","Grant","Greene","Hall","Hayes","Hughes","Jackson","Jensen","Kim","Kowalski","Lee","Lopez","Martin","Mendez","Miller","Murphy","Nguyen","Novak","Okoro","Ortiz","Patel","Perry","Price","Quinn","Ramos","Reed","Reyes","Russo","Santos","Shah","Simmons","Singh","Stone","Sullivan","Taylor","Thompson","Turner","Vega","Walker","Ward","Wells","Wong","Young","Zimmer","Bishop","Hart","Moreno"];

/** "Today" in the demo, so dashboards always tell the same story. */
export const DEMO_TODAY = "2026-10-15";
export const TOMORROW_LESSON = { date: "2026-10-16", title: "Lesson 1.12 · Percent problems: finding the whole", standardId: "NY-6.RP.3c" };
