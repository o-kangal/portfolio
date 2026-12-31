# Ideas

A notebook for the machine: things we want to try, add or look at some day. It is not a plan. Nothing
here is ordered, promised or finished thinking, and an idea may be dropped without a reason.

- New idea: add a line where it fits, however rough.
- Built: delete it here; if it brought a rule with it, that rule goes into [design.md](design.md).
- Dropped, and worth remembering why: move it to the end.

## Dürüm

- Visitors can pet Dürüm with an open-hand cursor. It purrs. At some random moment it has had enough:
  ears and tail warn first, then it swats, turns its back, and forgives after a while.
- The chief takes his own hand away while a visitor is petting.
- Dürüm shows up in the rooms behind the doors too, and meddles with whatever is in there.

## Rooms behind the doors

- **Projects:** AnkyLock's ankylosaur large in the middle, the other projects smaller around it. The
  first prototype of AnkyLock's room (`/lab/machine/`) has parts worth reusing: the wind-up
  ankylosaur that is a padlock, the text that turns into marks nobody can read, the curious cloud.
- Each project as a working part of the machine. Cheapest Hours could make something wait for the
  cheap hour.
- What waits behind the doors of Articles, Experience, Skills, Education and Contact? Still open.
- Every room is a new world one steps into, not a page with a drawing around it.
- Rooms are connected with each other by pipes and bridges, so one can wander on without going back.

## Finding one's way

- Every room has its own address, and the browser's back button does what people expect.
- A small map of the house.

## The house

- More steps in the chain from coffee bean to printed page.
- More engineers' habits and small stories that only patient visitors notice.
- Small fixes to the details and the office after living with them for a while.

## Words

- Friends try the site on test.okangal.com and say what they think of the texts.
- Read the English answers in the office again; they have not been reviewed yet.
- A Turkish CV. Until then both languages hand out the same PDF.
- Move the words from `src/components/lab/texts.ts` to where content and UI strings belong.

## Phones and other machines

- Phones may get a simpler layout in the same style. What replaces the lens where there is no mouse?
- Try it in Safari and Samsung Internet.
- Try it on a really weak computer; so far a slow one was only simulated.
- Measure how far the lens lags behind the hand, not only frames per second.
- A test that fails when the drawing gets slower than its budget.
- PixiJS for the moving layer was an option once. Only worth another look if our own code hits a wall.

## Becoming the real home page

- The machine moves from `/lab/` to the home page, with all content still in the HTML for readers,
  search engines and agents.
- The site's tests have to pass again: the lab pages have no metadata or proper counterparts, and use
  inline styles.
- Remove the old studies (`/lab/corner/`, `/lab/machine/`) once nothing in them is needed.

## Dropped, and why

- Spiders and cobwebs: old should mean mended, not abandoned.
- A page that scrolls from one section to the next: the house is there to be explored.
- A separate, softer drawing style for close views: it looked like another hand had drawn it.
