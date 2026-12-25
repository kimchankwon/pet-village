# The phone game is landscape only

The village is wide and the player steers with a thumbstick, so on a phone the
game now runs sideways: stick under the left thumb, buttons under the right, and
the world in between. We locked the app to landscape instead of supporting both
ways round, because every scene would otherwise need two layouts to design and
check. The browser version still fits an upright window, but new layouts are
designed and swept at 844×390 first.

The lock lives in the app's native settings, so older app builds stay upright
until they are updated from TestFlight or the App Store.
