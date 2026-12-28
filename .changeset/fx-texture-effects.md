---
'@uiness/fx': minor
---

Four texture effects for photos. `grain(amount, { size, animated })` is film grain: seeded, clumped over `size` px, strongest in the midtones, static unless `animated`. `fluted({ width, strength, angle })` shows the image through fluted glass, each flute squeezing a wider strip with light on one side and shade on the other. `lines({ spacing, angle, color, background })` engraves the image as parallel lines that swell where it is dark. `halftone` takes an `angle` for its dot screen and now defaults to 45 degrees, the angle print uses for black ink; pass `angle: 0` for the old square grid.
