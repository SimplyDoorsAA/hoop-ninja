/* What people say, and when. Stage: how many of the keepers of the light are put out. Wren does not know yet what the others know. */
export const KEEPERS = ['boss', 'moor_boss', 'fen_boss', 'cinder_boss', 'frost_boss', 'orchard_boss', 'vale_boss', 'shore_boss'];
export const stage = s => KEEPERS.filter(k => s[k]).length;
const FIRST = {
  odda: ['Sit, dear. Not there, that is the fire.', 'I am Odda. I am blind, not stupid, so do not nod at me.', 'This was Moorgate. It had four hundred people and a very good bakery. Now it has three people and me telling them what to do.', 'Bring us oak and stone, and we will make it a town again. The board by the steps says what is wanted.'],
  brannoch: ['You are the one who lit the crook. Good. I was getting tired of the dark.', 'Brannoch. Smith. I have an anvil, a hammer and no roof.', 'Bring me waxed iron and a few pennies and I will make whatever you are holding hurt more.'],
  quill: ['Customer! Real customer! Brannoch, look busy.', 'Quill. Everything here was found. Please do not ask where.', 'I buy things as well. I pay badly, but I am very grateful.'] };
const TALK = {
  odda: [['There is an old hall up Harrow Stair where they made candles. Somebody is still burning one. It should have gone out in the autumn.', 'Every one of them was a person first. Remember that, after.', 'You do not snore, do you? You do not anything. How restful.'],
    ['So the Warden is out. He kept that light for forty years and never once left his post. Say his name, if you ever learn it.', 'When your sister was small she asked me what the sun was for. I said, ask me at noon. I have felt bad about it since.', 'The moor road is open now. Mind the gallows. Mind the man walking under them more.'],
    ['Hold my hand a moment. Yes. Cold as a key. It is only the weather, I expect.', 'If somebody who loves you sits by your grave and says your name, you get up as yourself. It is an old story. I do not know why I thought of it.', 'You are mending more than walls, dear. People are leaving lamps out again.'],
    ['I felt something on my face this morning. Only a little. I did not say anything to the others.', 'You two were always the same. She lies when she is frightened, and so do you. You just do it more quietly.'],
    ['I have known since you sat down. I was waiting for you to ask. People do not thank you for being early.', 'Thirty-nine nights she said your name. I could hear her from here, when the wind dropped.', 'One voice brought you back, because there was no sun. If there were, you would want more than one. Be kind to people, dear.'],
    ['When the sun rises, the dead lie down. All of them. I am sorry. I would have told you a longer story if I had one.', 'Where do the dead go when the sun goes to bed? Do not ask me. Ask who will be there to call them.', 'You have put roofs over people. I wonder if you know how many of them have learned your name.'],
    ['I felt it on my face this morning. Only a little. I did not say anything to the others.', 'It is your choice, and it is a rotten one, and I would not tell you what to do for all the pies in the world.'],
    ['There you are. I had your name ready, just in case.', 'You may tell me how it went, dear. I like the part with the sandwich.']],
  brannoch: [['Your edge is a disgrace. Hand it over.', 'I had an apprentice. I do not want to talk about it.', 'I shut a door on somebody once. I do not want to talk about that either.'],
    ['You put out the Warden.', 'He was my father. He went up there to keep one light burning, for the boats. I should have gone up years ago. You did it gently, I hope.', 'He would have liked that somebody knocked first.'],
    ['I mended your boots while you slept. You do not have to say anything. Please do not say anything.', 'You lean a little to the left. Something wrong with your back? No. Forget I spoke.', 'That roof keeps the rain off. I keep looking up at it.'],
    ['Every blade I have made you has come back. Do the same.', 'Eat something. I know. Eat something anyway.'],
    ['I should have told you. I had the words ready. Then you asked about the boots.', 'Does it hurt? The back. I could make you a plate for it. A small one. Nobody would see.', 'Somebody said your name all night long, every night. You ought to know that.'],
    ['When it comes up, I will lose the best customer I ever had. I have not decided what I think about that.', 'I have put a new edge on it. It is the best one I have ever done. Do not thank me.'],
    ['I can see my own hands. I had no idea they were this ugly.', 'Go on. Do what you like about the sun. I will be here, making the soup.'],
    ['Your boots are done. They are always done.', 'I still lay you a place. I know. I like to lay the place.']],
  quill: [['There is a rooster in my pack. He has not crowed since the sun went out. We do not discuss it in front of him.', 'No refunds. The last owner was not using it.', 'You are doing very well, for somebody in your condition. Your lucky condition!'],
    ['I would sell you a warm coat, but I do not think you have noticed the cold.', 'I have a small bet with Brannoch. It is nothing to do with you. How are you feeling?', 'My neck? A tight collar. I had a disagreement with a magistrate.'],
    ['You never eat the pies. You buy them and carry them about. I am not complaining.', 'Buy two and I will tell you which one bites.'],
    ['He ruffled his feathers this morning. The rooster. I have told him not to be hasty.', 'I looked at the moon for an hour. I did not try to sell it to anybody.'],
    ['They hanged me in the spring. I got up in the winter, very refreshed. My aunt said my name. She wanted her money.', 'The food is wasted on us, but nobody can ever be rude to you about sleeping late.', 'I told them you would take it well. I owe Brannoch another hat.'],
    ['When it comes up I go too, you know. I try not to think about it. I think about hats.', 'If you should happen to be late to the shore, I for one would not say a word.', 'It has been a very good death. I would like that written down.'],
    ['He ruffled his feathers again. I have left Brannoch the pack. He does not know yet. Do not tell him about the rooster.', 'Whatever you decide, I had you at ten to one.'],
    ['Still here! Do not ask how. I am not asking.', 'He crowed. It was horrible. I cried for an hour.']] };
export const WHO = { odda: { name: 'Odda', is: 'Who remembers' }, brannoch: { name: 'Brannoch', is: 'The smith' }, quill: { name: 'Quill', is: 'Finder of things' } };
const mood = s => s.ended ? 7 : s.shore_boss ? 6 : s.vale_boss ? 5 : s.orchard_boss ? 4 : Math.min(3, stage(s));
/* what this person says now: an array of lines, the first time; one line after that */
export function speak(s, id) { const m = s.met || (s.met = {}); if (!m[id]) { m[id] = 1; return FIRST[id]; } const T = TALK[id], g = mood(s), k = id + g, i = m[k] || 0; m[k] = i + 1; return [T[g][i % T[g].length]]; }
