// Little Ledger state rules for all 50 states and DC. Re-checked with the weekly facts check.
// Sources: 529 = savingforcollege.com state tax table (2026 tax year); child tax credits = NCSL (May 2026) and Tax Policy Center;
// paid leave = each state's own program site; birth certificates = CDC Where to Write; Medicaid/CHIP = InsureKidsNow.gov.
window.LL_STATE_META={"checked": "2026-12-26", "src": {"s529": "https://www.savingforcollege.com/compare-529-plans/state-tax-deductions", "ctc": "https://www.ncsl.org/human-services/child-tax-credit-overview", "ctc2": "https://taxpolicycenter.org/briefing-book/how-do-state-child-tax-credits-work", "vital": "https://www.cdc.gov/nchs/w2w/index.htm", "medicaid": "https://www.insurekidsnow.gov/coverage"}};
window.LL_STATE_INFO={
"Alabama": {
"vital": "https://www.cdc.gov/nchs/w2w/alabama.htm",
"s529": {
"k": "ded",
"s": 5000,
"j": 10000,
"pb": false,
"any": false,
"x": ""
}
},
"Alaska": {
"vital": "https://www.cdc.gov/nchs/w2w/alaska.htm",
"s529": {
"k": "notax"
}
},
"Arizona": {
"vital": "https://www.cdc.gov/nchs/w2w/arizona.htm",
"s529": {
"k": "ded",
"s": 2000,
"j": 4000,
"pb": true,
"any": true,
"x": ""
},
"ctc": "Arizona Dependent Credit: $100 per child under 17 (less at high incomes). Not refundable."
},
"Arkansas": {
"vital": "https://www.cdc.gov/nchs/w2w/arkansas.htm",
"s529": {
"k": "ded",
"s": 5000,
"j": 10000,
"pb": false,
"any": true,
"x": "Deposits to another state's plan count up to $3,000 ($6,000 joint)."
}
},
"California": {
"vital": "https://www.cdc.gov/nchs/w2w/california.htm",
"pfl": {
"name": "Paid Family Leave (PFL)",
"url": "https://edd.ca.gov/en/disability/paid-family-leave/",
"tip": "Birth parents usually file State Disability Insurance first, then Paid Family Leave for bonding."
},
"s529": {
"k": "none"
},
"ctc": "Young Child Tax Credit: for a child under 6 in a family that qualifies for the CalEITC. One credit per household, refundable."
},
"Colorado": {
"vital": "https://www.cdc.gov/nchs/w2w/colorado.htm",
"pfl": {
"name": "FAMLI",
"url": "https://famli.colorado.gov/",
"tip": "Covers bonding with a new, adopted or foster child."
},
"s529": {
"k": "ded",
"s": 26200,
"j": 39200,
"pb": true,
"any": false,
"x": ""
},
"ctc": "Colorado Family Affordability Tax Credit: refundable, based on income, largest for children under 6."
},
"Connecticut": {
"vital": "https://www.cdc.gov/nchs/w2w/connecticut.htm",
"pfl": {
"name": "CT Paid Leave",
"url": "https://ctpaidleave.org/",
"tip": "Apply under \"starting or expanding my family\"."
},
"s529": {
"k": "ded",
"s": 5000,
"j": 10000,
"pb": false,
"any": false,
"x": ""
}
},
"Delaware": {
"vital": "https://www.cdc.gov/nchs/w2w/delaware.htm",
"pfl": {
"name": "Delaware Paid Leave",
"url": "https://labor.delaware.gov/delaware-paid-leave/",
"tip": "Benefits began Jan. 1, 2026."
},
"s529": {
"k": "ded",
"s": 1000,
"j": 2000,
"pb": false,
"any": false,
"x": ""
}
},
"District of Columbia": {
"vital": "https://www.cdc.gov/nchs/w2w/dc.htm",
"pfl": {
"name": "DC Paid Family Leave",
"url": "https://does.dc.gov/page/dc-paid-family-leave",
"tip": "Up to 12 weeks of parental leave to bond with a new child."
},
"s529": {
"k": "ded",
"s": 4000,
"j": 8000,
"pb": false,
"any": false,
"x": ""
},
"ctc": "DC Child Tax Credit: refundable, per child, with income limits."
},
"Florida": {
"vital": "https://www.cdc.gov/nchs/w2w/florida.htm",
"s529": {
"k": "notax"
}
},
"Georgia": {
"vital": "https://www.cdc.gov/nchs/w2w/georgia.htm",
"s529": {
"k": "ded",
"s": 4000,
"j": 8000,
"pb": true,
"any": false,
"x": ""
},
"ctc": "Georgia Child Tax Credit (new in 2026): $250 per child under 6. Not refundable."
},
"Hawaii": {
"vital": "https://www.cdc.gov/nchs/w2w/hawaii.htm",
"s529": {
"k": "none"
}
},
"Idaho": {
"vital": "https://www.cdc.gov/nchs/w2w/idaho.htm",
"s529": {
"k": "ded",
"s": 6000,
"j": 12000,
"pb": false,
"any": false,
"x": ""
}
},
"Illinois": {
"vital": "https://www.cdc.gov/nchs/w2w/illinois.htm",
"s529": {
"k": "ded",
"s": 10000,
"j": 20000,
"pb": false,
"any": false,
"x": ""
},
"ctc": "Illinois Child Tax Credit: 40% of your Illinois earned income credit, for a child under 12. Refundable."
},
"Indiana": {
"vital": "https://www.cdc.gov/nchs/w2w/indiana.htm",
"s529": {
"k": "credit",
"s": null,
"j": null,
"pb": false,
"any": false,
"x": "A tax credit of 20% of what you put in, up to a $1,500 credit a year."
}
},
"Iowa": {
"vital": "https://www.cdc.gov/nchs/w2w/iowa.htm",
"s529": {
"k": "ded",
"s": 6100,
"j": 12200,
"pb": true,
"any": false,
"x": ""
}
},
"Kansas": {
"vital": "https://www.cdc.gov/nchs/w2w/kansas.htm",
"s529": {
"k": "ded",
"s": 3000,
"j": 6000,
"pb": true,
"any": true,
"x": ""
}
},
"Kentucky": {
"vital": "https://www.cdc.gov/nchs/w2w/kentucky.htm",
"s529": {
"k": "none"
}
},
"Louisiana": {
"vital": "https://www.cdc.gov/nchs/w2w/louisiana.htm",
"s529": {
"k": "ded",
"s": 2400,
"j": 4800,
"pb": true,
"any": false,
"x": ""
}
},
"Maine": {
"vital": "https://www.cdc.gov/nchs/w2w/maine.htm",
"pfl": {
"name": "Maine Paid Family and Medical Leave",
"url": "https://www.maine.gov/paidleave/",
"tip": "Benefits began May 1, 2026."
},
"s529": {
"k": "ded",
"s": 1000,
"j": 1000,
"pb": true,
"any": true,
"x": ""
},
"ctc": "Maine Dependent Exemption Tax Credit: $300 per child, refundable."
},
"Maryland": {
"vital": "https://www.cdc.gov/nchs/w2w/maryland.htm",
"pflSoon": {
"name": "Maryland FAMLI",
"url": "https://paidleave.maryland.gov/",
"tip": "Benefits start January 2028. A child born before then still counts if you take the leave after benefits begin and within the child's first year."
},
"s529": {
"k": "ded",
"s": 2500,
"j": 5000,
"pb": true,
"any": false,
"x": ""
},
"ctc": "Maryland Child Tax Credit: refundable, for low incomes (under about $15,000), young children or children with a disability."
},
"Massachusetts": {
"vital": "https://www.cdc.gov/nchs/w2w/massachusetts.htm",
"pfl": {
"name": "Paid Family and Medical Leave (PFML)",
"url": "https://www.mass.gov/orgs/department-of-family-and-medical-leave",
"tip": "Covers bonding with a new child."
},
"s529": {
"k": "ded",
"s": 1000,
"j": 2000,
"pb": false,
"any": false,
"x": ""
},
"ctc": "Massachusetts Child and Family Tax Credit: $440 per child under 13, refundable."
},
"Michigan": {
"vital": "https://www.cdc.gov/nchs/w2w/michigan.htm",
"s529": {
"k": "ded",
"s": 5000,
"j": 10000,
"pb": false,
"any": false,
"x": ""
}
},
"Minnesota": {
"vital": "https://www.cdc.gov/nchs/w2w/minnesota.htm",
"pfl": {
"name": "Minnesota Paid Leave",
"url": "https://paidleave.mn.gov/",
"tip": "Benefits began Jan. 1, 2026."
},
"s529": {
"k": "ded",
"s": 1500,
"j": 3000,
"pb": false,
"any": true,
"x": "Lower incomes can take a credit of up to $500 instead."
},
"ctc": "Minnesota Child Tax Credit: up to $1,750 per child, refundable, for low and moderate incomes."
},
"Mississippi": {
"vital": "https://www.cdc.gov/nchs/w2w/mississippi.htm",
"s529": {
"k": "ded",
"s": 10000,
"j": 20000,
"pb": false,
"any": false,
"x": ""
}
},
"Missouri": {
"vital": "https://www.cdc.gov/nchs/w2w/missouri.htm",
"s529": {
"k": "ded",
"s": 8000,
"j": 16000,
"pb": false,
"any": true,
"x": ""
}
},
"Montana": {
"vital": "https://www.cdc.gov/nchs/w2w/montana.htm",
"s529": {
"k": "ded",
"s": 4600,
"j": 9200,
"pb": false,
"any": true,
"x": ""
}
},
"Nebraska": {
"vital": "https://www.cdc.gov/nchs/w2w/nebraska.htm",
"s529": {
"k": "ded",
"s": 10000,
"j": 10000,
"pb": false,
"any": false,
"x": ""
}
},
"Nevada": {
"vital": "https://www.cdc.gov/nchs/w2w/nevada.htm",
"s529": {
"k": "notax"
}
},
"New Hampshire": {
"vital": "https://www.cdc.gov/nchs/w2w/new_hampshire.htm",
"s529": {
"k": "notax"
}
},
"New Jersey": {
"vital": "https://www.cdc.gov/nchs/w2w/new_jersey.htm",
"pfl": {
"name": "Family Leave Insurance",
"url": "https://www.nj.gov/labor/myleavebenefits/",
"tip": "Covers bonding with a new child."
},
"s529": {
"k": "ded",
"s": 10000,
"j": 10000,
"pb": false,
"any": false,
"x": "Income limits apply."
},
"ctc": "New Jersey Child Tax Credit: up to $1,250 per child under 6 for 2026, refundable, with income limits."
},
"New Mexico": {
"vital": "https://www.cdc.gov/nchs/w2w/new_mexico.htm",
"s529": {
"k": "ded",
"s": "full",
"j": "full",
"pb": false,
"any": false,
"x": ""
},
"ctc": "New Mexico Child Income Tax Credit: refundable, per child, larger at lower incomes."
},
"New York": {
"vital": "https://www.cdc.gov/nchs/w2w/new_york.htm",
"pfl": {
"name": "NY Paid Family Leave",
"url": "https://paidfamilyleave.ny.gov/",
"tip": "Covers bonding with a newborn, adopted or foster child."
},
"s529": {
"k": "ded",
"s": 5000,
"j": 10000,
"pb": false,
"any": false,
"x": ""
},
"ctc": "Empire State Child Credit: for 2025 and 2026, up to $1,000 per child age 3 and under and $330 per child 4 to 16, refundable."
},
"North Carolina": {
"vital": "https://www.cdc.gov/nchs/w2w/north_carolina.htm",
"s529": {
"k": "none"
}
},
"North Dakota": {
"vital": "https://www.cdc.gov/nchs/w2w/north_dakota.htm",
"s529": {
"k": "ded",
"s": 5000,
"j": 10000,
"pb": false,
"any": false,
"x": ""
}
},
"Ohio": {
"vital": "https://www.cdc.gov/nchs/w2w/ohio.htm",
"s529": {
"k": "ded",
"s": 4000,
"j": 4000,
"pb": true,
"any": true,
"x": ""
}
},
"Oklahoma": {
"vital": "https://www.cdc.gov/nchs/w2w/oklahoma.htm",
"s529": {
"k": "ded",
"s": 10000,
"j": 20000,
"pb": false,
"any": false,
"x": ""
},
"ctc": "Oklahoma Child Tax Credit: 5% of your federal credit if income is $100,000 or less. Not refundable."
},
"Oregon": {
"vital": "https://www.cdc.gov/nchs/w2w/oregon.htm",
"pfl": {
"name": "Paid Leave Oregon",
"url": "https://paidleave.oregon.gov/",
"tip": "Use it within the child's first year."
},
"s529": {
"k": "credit",
"s": null,
"j": null,
"pb": false,
"any": false,
"x": "A tax credit of about $180 a year ($360 joint), higher for lower incomes."
},
"ctc": "Oregon Kids Credit: up to $1,000 per young child for low incomes, refundable."
},
"Pennsylvania": {
"vital": "https://www.cdc.gov/nchs/w2w/pennsylvania.htm",
"s529": {
"k": "ded",
"s": 19000,
"j": 38000,
"pb": true,
"any": true,
"x": ""
}
},
"Rhode Island": {
"vital": "https://www.cdc.gov/nchs/w2w/rhode_island.htm",
"pfl": {
"name": "Temporary Caregiver Insurance (TCI)",
"url": "https://dlt.ri.gov/individuals/temporary-disability-caregiver-insurance",
"tip": "Apply within 30 days of the first day of bonding leave, and within the child's first 12 months."
},
"s529": {
"k": "ded",
"s": 500,
"j": 1000,
"pb": false,
"any": false,
"x": ""
},
"ctc": "Rhode Island Child Tax Credit starts with the 2027 tax year: $330 per child under 19, with income limits."
},
"South Carolina": {
"vital": "https://www.cdc.gov/nchs/w2w/south_carolina.htm",
"s529": {
"k": "ded",
"s": "full",
"j": "full",
"pb": false,
"any": false,
"x": ""
}
},
"South Dakota": {
"vital": "https://www.cdc.gov/nchs/w2w/south_dakota.htm",
"s529": {
"k": "notax"
}
},
"Tennessee": {
"vital": "https://www.cdc.gov/nchs/w2w/tennessee.htm",
"s529": {
"k": "notax"
}
},
"Texas": {
"vital": "https://www.cdc.gov/nchs/w2w/texas.htm",
"s529": {
"k": "notax"
}
},
"Utah": {
"vital": "https://www.cdc.gov/nchs/w2w/utah.htm",
"s529": {
"k": "credit",
"s": null,
"j": null,
"pb": true,
"any": false,
"x": "A tax credit of about 4.5% of deposits, up to about $112 per child ($224 joint)."
},
"ctc": "Utah Child Tax Credit: up to $1,000 per young child, reduced as income rises. Not refundable."
},
"Vermont": {
"vital": "https://www.cdc.gov/nchs/w2w/vermont.htm",
"s529": {
"k": "credit",
"s": null,
"j": null,
"pb": true,
"any": false,
"x": "A 10% tax credit on up to $2,500 per child ($5,000 joint), so up to $250 ($500)."
},
"ctc": "Vermont Child Tax Credit: up to $1,000 per young child, refundable, reduced above $125,000 of income."
},
"Virginia": {
"vital": "https://www.cdc.gov/nchs/w2w/virginia.htm",
"pflSoon": {
"name": "Virginia paid family and medical leave",
"url": null,
"tip": "Benefits start Dec. 1, 2028."
},
"s529": {
"k": "ded",
"s": 4000,
"j": 4000,
"pb": false,
"any": false,
"x": "The $4,000 is per account a year; extra carries forward."
}
},
"Washington": {
"vital": "https://www.cdc.gov/nchs/w2w/washington.htm",
"pfl": {
"name": "Paid Family and Medical Leave",
"url": "https://paidleave.wa.gov/",
"tip": "Covers bonding with a new child."
},
"s529": {
"k": "notax"
}
},
"West Virginia": {
"vital": "https://www.cdc.gov/nchs/w2w/west_virginia.htm",
"s529": {
"k": "ded",
"s": "full",
"j": "full",
"pb": false,
"any": false,
"x": ""
}
},
"Wisconsin": {
"vital": "https://www.cdc.gov/nchs/w2w/wisconsin.htm",
"s529": {
"k": "ded",
"s": 5280,
"j": 5280,
"pb": true,
"any": false,
"x": ""
}
},
"Wyoming": {
"vital": "https://www.cdc.gov/nchs/w2w/wyoming.htm",
"s529": {
"k": "notax"
}
}
};
