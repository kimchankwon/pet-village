# 3D art is baked into 2D atlases

We wanted the rounded 3D look of Hushfall and Carat Cove without turning a
finished 2D game into a 3D one. Models are rendered ahead of time and packed into
WebP atlases, and the game still draws sprites. The penguin is a real 3D model
rendered from every angle, so it can face any way it walks.

We considered drawing the world live with three.js, as Carat Cove does. That
means rewriting every scene and mini-game and costs more battery inside a
WebView. The price of baking is that a new pose or a new angle needs a bake
(`npm run art:render`, then `npm run art:bake`), not a code change.

Existing pets, clothes and duellists keep their designs: they are cleaned and
shaded from the original sprites, not modelled again. The puffles are the
exception and became the Gemlings, an original family. Their save ids still start
with `puffle-` so nobody loses a pet.
