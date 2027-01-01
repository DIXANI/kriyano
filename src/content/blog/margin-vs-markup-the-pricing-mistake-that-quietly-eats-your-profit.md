---
title: "Margin vs Markup: The Pricing Mistake That Quietly Eats Your Profit"
description: "A 40% markup is not a 40% margin — on a $60 cost it leaves you $16 short per sale. The two formulas, a conversion table, the discount trap, and a five-step pricing check you can run before you quote."
pubDate: 2027-01-01
category: "Business Tools"
tags: ["pricing", "margin", "markup", "small-business", "freelancing"]
relatedTool: "/tools/margin-calculator/"
draft: false
---

Here is a pricing conversation that happens in small businesses every week. Someone decides they want a 40% margin on a product that costs $60. They add 40% to the cost, set the price at $84, and move on feeling covered. They are not covered. That price earns $24 of gross profit on an $84 sale — a margin of 28.6%, not 40%. The missing $16 per sale never shows up as an error anywhere. It just quietly never arrives.

The mistake is treating **markup** and **margin** as the same percentage. They describe the same profit, but they divide it by different things — and that one difference decides whether your price actually does what you intended. You can check any of the examples below in the free [Margin & Markup Calculator](/tools/margin-calculator/), which converts between the two and shows what a discount does to the result.

## Same profit, two different percentages

Start with the simplest case. An item costs 75 and sells for 100. Gross profit is 25 either way you look at it:

- **Markup** = profit ÷ cost = 25 ÷ 75 = **33.33%**. It answers: *how much did I add on top of what it cost me?*
- **Gross margin** = profit ÷ selling price = 25 ÷ 100 = **25%**. It answers: *how much of each sale do I keep before overheads?*

Markup is always the bigger number, because cost is always smaller than price. That is exactly why the confusion is so expensive: whichever percentage you *meant*, if you apply it as the other one, you underprice.

Two consequences follow from the definitions. Margin can never reach 100% on anything with a positive cost — that would need an infinite price. Markup has no ceiling at all: a 200% markup is perfectly possible, and it still equals only a 66.7% margin.

## The conversion table worth memorising

You do not need to memorise formulas if you keep this table nearby. Each row is the same price described both ways:

| Markup on cost | Gross margin | Price on a $100 cost |
| --- | --- | --- |
| 10% | 9.1% | $110 |
| 25% | 20.0% | $125 |
| 50% | 33.3% | $150 |
| 100% | 50.0% | $200 |
| 200% | 66.7% | $300 |

The two conversion formulas behind it, for when your number is not in the table:

```text
margin = markup ÷ (1 + markup)
markup = margin ÷ (1 − margin)
```

Use decimals, not percents: a 50% markup is `0.50 ÷ 1.50 = 0.333`, a 33.3% margin. Going the other way, a 40% target margin needs a markup of `0.40 ÷ 0.60 = 0.667` — you have to add 66.7% to the cost, not 40%.

## Pricing from a target margin: divide, don't add

This is where the money leaks. If you know the margin you need, the price formula is:

```text
price = cost ÷ (1 − target margin)
```

Worked example, the one from the top of this article. Cost is $60, target margin is 40%:

- **The adding mistake:** $60 × 1.40 = **$84**. Profit $24, margin 24 ÷ 84 = **28.6%**.
- **The correct price:** $60 ÷ (1 − 0.40) = $60 ÷ 0.60 = **$100**. Profit $40, margin 40 ÷ 100 = **40%**.

That is $16 less profit on every unit. At 500 units it is $8,000 of gross profit that was planned, priced for, and never collected — with no invoice ever looking wrong. If you price from markup instead, the formula really is multiplication (`price = cost × (1 + markup)`), which is why the first question to ask about any percentage in a spreadsheet, a supplier quote or a pricing rule is: *a percentage of what?*

## The discount trap: 20% off can halve your profit

Discounts are taken off the selling price, but your cost does not move — so a discount cuts profit far faster than it cuts price. Take the correctly priced item above: cost $60, price $100, profit $40, margin 40%.

Now run a 20% promotion. The price falls to $80. Profit falls to $20 — **half of what it was** — and the achieved margin is 20 ÷ 80 = 25%. A "20% off" sale cost you 50% of your profit, because the whole discount comes out of the profit slice, not out of the cost slice.

The useful question before any promotion is the floor price: the lowest price that still holds the margin you refuse to go below. If that floor margin is 20% on a $60 cost, the floor price is $60 ÷ 0.80 = **$75** — so from a $100 list price you can discount at most 25% before you break your own rule. Working the floor out *before* the sale starts is much cheaper than discovering it in the month-end numbers. The [calculator](/tools/margin-calculator/) shows the achieved margin after a discount, so you can test a promotion in seconds.

## What "cost" has to include (and what margin is not)

Both formulas are only as honest as the cost you feed them. For a product, cost should be the landed cost: purchase price plus shipping in, duties and packaging — everything that scales with each unit sold. For a service or a freelance quote, it is your delivery cost: your time at a real internal rate, subcontractors, materials and travel.

Three limits to keep in view:

- **Gross margin is not net profit.** Rent, salaries, software, marketing and tax still come out of it. A healthy gross margin can still sit on top of an unprofitable business.
- **Fees charged on the price come out of margin.** Payment processing, marketplace commissions and similar percentage-of-price charges are calculated on the selling price, so they subtract directly from your margin percentage. Either build them into the cost you enter or account for them separately — just do not count them twice, and do not forget them. The calculator excludes taxes, fees and overhead unless you include them in the cost.
- **Work tax-exclusive.** If your price includes VAT or sales tax, strip the tax out before calculating margin; tax you collect for the government was never your revenue.

## A five-step pricing check before you quote

1. **Write down the true unit cost** — landed cost for products, delivery cost for services, tax-exclusive.
2. **Decide which percentage you are targeting.** If the goal is "keep X% of every sale," that is margin. If it is "add X% to cost," that is markup. Say which one out loud.
3. **Price with the matching formula** — divide by `(1 − margin)` for a margin target, multiply by `(1 + markup)` for a markup target — or enter both numbers in the [Margin & Markup Calculator](/tools/margin-calculator/) and read the other percentage back.
4. **Stress-test the discount.** Enter the promotion you might run and check the achieved margin and the floor price before you advertise anything.
5. **Put the final price in writing properly.** Once the number is right, build the customer-facing document with the free [Quotation Builder](/tools/quotation-builder/) — line items, discount and tax handled in the right order, saved as a PDF. If you are pricing a whole one-person operation rather than one product, our [free dev-tools stack for a one-person business](/blog/the-free-dev-tools-stack-for-a-one-person-business-12-tools-one-workflow/) covers the rest of the toolkit.

## The one-sentence version

Markup is profit measured against cost; margin is the same profit measured against price. Add a percentage to cost and you have set a markup, whatever you called it — so if the number in your plan is a margin, divide instead of adding, and check the discount before it checks you.
