---
title: Finance
description: "A bank on a phone: send, exchange and split money, plan the month, save in pots and buy from a live market. One balance runs through all of it."
template: guide
status: experimental
related: [components/amount-input, components/transaction-row, components/payment-card, components/split-bill, components/money-pots, components/cashflow-line, components/candle-chart, components/order-book]
---

An invented bank with one account. On a phone three views share the screen, on a wide screen they stand side by side.

::example{id=showcase-finance}

- The balance is one signal, shown by [AnimatedNumber](/components/animated-number/). Whatever happens below takes from it or puts into it.
- Every payment goes through one function: a [TransactionRow](/components/transaction-row/) arrives as pending, settles, and only then the balance changes. A refused one leaves it alone. Freeze the [PaymentCard](/components/payment-card/) and press Pay to see that.
- Send opens a [Sheet](/components/sheet/) with an [AmountInput](/components/amount-input/) that knows the balance. When the check has been seen, the sheet closes and the row arrives. Exchange does the same with a [CurrencySwap](/components/currency-swap/).
- The dinner opens into its receipt, with a [SplitBill](/components/split-bill/) inside. "Ask for it" adds a row for everybody who pays a part.
- [CashflowLine](/components/cashflow-line/) follows the balance, so a transfer moves the day the money runs out. In [MoneyPots](/components/money-pots/) the Everyday pot is the balance: a drop from Lisbon can save the month.
- [PriceTicker](/components/price-ticker/) chooses what the [CandleChart](/components/candle-chart/) and the [OrderBook](/components/order-book/) show. Prices change ten times a second, and one pause stops all three. Buying costs every level of the book at its own price.
