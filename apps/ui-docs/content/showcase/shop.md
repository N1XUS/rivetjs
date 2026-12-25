---
title: Shop
description: "One order from the first look to the door: a price range, a bag with a delivery day and a promo code, and a parcel to follow."
template: guide
status: experimental
related: [components/price-range, components/promo-code, components/delivery-picker, components/order-tracker]
---

An invented shop with one order. On a phone three views share the screen, on a wide screen they stand side by side.

::example{id=showcase-shop}

- [PriceRange](/components/price-range/) stands over the products. The list changes when the finger lifts.
- The bag is one signal. A [NumberStepper](/components/number-stepper/) or the plus on a product changes it, and the sum, the discount and the way to a free delivery follow.
- [DeliveryPicker](/components/delivery-picker/) and the bill work out the price of the delivery with the same function, `deliveryPrice`. One more shirt makes it free.
- [PromoCode](/components/promo-code/) takes ten percent off with SPRING10, and off every later change of the bag.
- [OrderTracker](/components/order-tracker/) gets the window that was chosen. Pick the order up in a shop, and its stops and words are other ones.
