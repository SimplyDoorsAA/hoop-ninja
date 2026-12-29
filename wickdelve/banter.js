/* What is said along the way, apart from the pages and the scenes (staydown.js): the brother or sister through the lantern, and the people of the camp about what the hero has just done.
   The lantern in the coffin is one of a pair, lit off the same match when the two were small. What is whispered into one comes out of the other.
   Everything in pairs is [Wren is played and Sorrel speaks, Sorrel is played and Wren speaks]. k: the other one, h: the hero, n: told. When it is said is worked out in voices.js. */

/* ----- talks on the road. Each is heard once. in: which part of the story (voices.js: part); land: only there; after / until: a page read (or not yet) ----- */
export const ROAD = [
  { id: 'lamp', in: 'before', first: true, say: [
    ['n:Your lantern coughs.', 'k:Hello? Is this thing still... Wren?', 'h:Sorrel?', 'k:No.', 'n:You had one each when you were small, lit off the same match. What was whispered into one came out of the other. You were supposed to be asleep.'],
    ['n:Your lantern clears its throat.', 'k:Sorrel.', 'h:Wren? You kept yours?', 'k:No.', 'n:You had one each when you were small, lit off the same match. What was whispered into one came out of the other. You were supposed to be asleep.']] },
  { id: 'home', in: 'before', land: 0, say: [
    ['k:I am not talking to you, by the way. I am only making sure it works.', 'h:It works.', 'k:Good. Go home.', 'h:Which way is home?', 'k:Down. About six feet.'],
    ['k:You should turn round.', 'h:Why?', 'n:He thinks about it for the whole length of a field.', 'k:It is cold.', 'h:I am not cold.', 'n:He does not say anything for a while after that.']] },
  { id: 'nice', in: 'before', land: 0, say: [
    ['h:There are dead people all over this road, Sorrel.', 'k:Are there? Fancy. Do they seem... nice?', 'h:One of them tried to eat my arm.', 'k:But apart from that.'],
    ['h:There are dead people all over this road, Wren.', 'k:Yes.', 'h:Did you know about that?', 'k:Yes.', 'h:Were you going to say something?', 'k:Mind the dead people.']] },
  { id: 'ladder', in: 'before', land: 0, after: 'keep', say: [
    ['k:You looked thin. From up there.', 'h:You kicked the ladder off the wall.', 'k:I needed both hands to wave.'],
    ['h:You pulled up the ladder.', 'k:It was a good ladder.']] },
  { id: 'boats', in: 'before', land: 1, after: 'ferry', say: [
    ['h:Somebody cut the ferry rope, Sorrel.', 'n:There is a silence.', 'k:Did they.'],
    ['h:Somebody cut the ferry rope, Wren.', 'k:Yes.', 'h:There were people on it.', 'k:I know how many.']] },
  { id: 'dare', in: 'before', land: 1, say: [
    ['k:Truth or dare?', 'h:I am up to my knees in a bog.', 'k:Dare, then. I dare you to sit down in it and not move for thirty-nine... for a bit.'],
    ['h:Say something, Wren. It is very quiet out here.', 'k:Something.', 'n:You are almost sure that was a joke. It would be his third.']] },
  { id: 'eaten', in: 'before', land: 1, say: [
    ['k:Have you eaten?', 'h:I am not hungry.', 'k:No. No, you would not be.', 'h:What does that mean?', 'k:It means you are on a road! Nobody is hungry on a road! Goodbye!'],
    ['k:Did you eat the lunch?', 'h:I was not hungry.', 'n:There is a long pause.', 'k:It was the good cheese.']] },
  { id: 'hot', in: 'before', land: 2, say: [
    ['k:Is it hot there? Are you hot?', 'h:Not especially.', 'k:There is a mountain on fire next to you.', 'h:I had noticed it.', 'k:Right. Good. Carry on not being hot.'],
    ['k:Are you burnt?', 'h:No.', 'k:Look properly.', 'h:I am not burnt, Wren.', 'n:He sounds as if he had hoped for something else.']] },
  { id: 'ringer', in: 'before', land: 2, until: 'bell', say: [
    ['h:Do you hear that bell?', 'k:He is late with it. He is always late with it.', 'h:You know him?', 'k:I asked him for something once. Let him finish the peal, if you can. Before you... let him finish.'],
    ['h:Do you hear that bell?', 'k:He is ringing them home.', 'h:You know him?', 'k:I asked him for something once.']] },
  { id: 'slip', in: 'before', land: 2, after: 'works', say: [
    ['h:You had me flat on my back, and you let me get up.', 'k:My hand slipped.', 'h:Eleven times.', 'k:I have very slippery hands.'],
    ['h:You swept the road before you hit me.', 'k:There was gravel.']] },
  { id: 'beach', in: 'before', land: 3, until: 'gloves', say: [
    ['k:If you see a beach, do not look at it.', 'h:Why? What is on it?', 'k:Sand.'],
    ['k:Do not go by the shore.', 'h:Why not?', 'k:Wind.']] },
  { id: 'palms', in: 'before', land: 3, after: 'gloves', say: [
    ['h:I found your gloves.', 'n:Nothing, for a long time.', 'k:They were old ones.'],
    ['h:I found your gloves, Wren.', 'k:Keep them.', 'h:They have no palms.', 'k:No.']] },
  { id: 'thin', in: 'before', land: 3, say: [
    ['k:Stay off the ice. I mean it. This is not one of the funny ones.', 'h:You are worried about me.', 'k:I am worried about the ice.'],
    ['k:Walk at the edge. Not in the middle.', 'h:Is that an order?', 'k:Please.', 'n:He does not use that one often.']] },
  { id: 'breath', in: 'hush', land: 4, say: [
    ['k:Wren?', 'h:I am here.', 'k:I know. I just... Nothing. Never mind.'],
    ['k:Sorrel.', 'h:What is it?', 'n:You can hear him breathing. You listen for a while. It strikes you that it is only one of you.']] },
  { id: 'snuff', in: 'hush', land: 4, say: [
    ['k:If somebody there tells you something. About you. Could you possibly not listen?', 'h:Listen to what?', 'n:The light goes small, as if somebody had put a hand round it.'],
    ['k:He will tell you something. The man with the lamps.', 'h:What will he tell me, Wren?', 'n:The light goes small, as if somebody had put a hand round it.']] },
  { id: 'coal', in: 'knows', after: 'known', say: [
    ['h:I sat on a lit coal, Sorrel. They all watched.', 'k:Was it funny?', 'h:It was quite funny.', 'k:There is a fire up ahead. Come and shout at me properly.'],
    ['h:You should have told me.', 'k:Yes.', 'h:Is that all? Yes?', 'k:I wrote it down. Eleven times. It never looked right.', 'k:There is a fire up ahead. Come and sit.']] },
  { id: 'crow', in: 'beside', say: [
    ['h:What was it like? The thirty-nine nights.', 'k:Wet. You missed a very good argument I had with a crow.', 'h:Who won?', 'k:He had a point.'],
    ['h:What did you say to me, for thirty-nine nights?', 'k:Your name.', 'h:Only that?', 'k:I told you about the roof.', 'h:What about the roof?', 'k:It leaks.']] },
  { id: 'blink', in: 'beside', say: [
    ['k:What is it like? Being... you know.', 'h:Dead.', 'k:I was going to say tall.', 'h:Quiet. Nothing hurts. I keep forgetting to blink.', 'k:I had noticed about the blinking.'],
    ['h:You keep looking at my feet.', 'k:You walk without a sound now.', 'n:After that you kick a stone now and then, so that he can hear you.']] },
  { id: 'order', in: 'beside', say: [
    ['h:If it had been me inside, and you on the road, I would have shut the doors.', 'k:I know you would. And then what would you have done?', 'n:You walk on for a while. You both know what you would have done then.'],
    ['h:I gave you that order. Shut the doors. You did right.', 'n:He does not answer for so long that you think he has not heard.', 'k:I would like you to stop saying that.']] },
  { id: 'mute', in: 'taken', land: 6, after: 'tidy', say: [
    ['n:The little light that Ottoline gave you is a good light. It does not talk. You had not thought that you would mind.'],
    ['n:The little light that Ottoline gave you is a good light. It does not say two words together. You had not thought that you would mind.']] },
  { id: 'back', in: 'late', land: 6, after: 'doors', say: [
    ['n:You have your lantern back. You can tell that she is there. You can hear her deciding not to speak.'],
    ['n:You have your lantern back. You can tell that he is there. It is the same silence as usual, but there is more of it.']] },
  { id: 'behind', in: 'late', land: 7, say: [
    ['k:There is an army behind you. I only mention it.', 'h:Are you helping me?', 'k:I am helping you slowly.'],
    ['k:Army. Behind you.', 'h:I can hear them.', 'k:Left fork is shorter.', 'h:Are you telling me to hurry?', 'k:No.', 'k:Not the left fork, then.']] },
  { id: 'view', in: 'late', after: 'astro', say: [
    ['k:You never stop and look at anything. Stop and look at something!', 'h:I know what you are doing, Sorrel.', 'k:Well, it is a nice view.'],
    ['k:You could rest a while.', 'h:I know what you are doing, Wren.', 'k:Yes.', 'n:He never could do it. It is one of the things you like about him.']] },
  { id: 'moon', in: 'late', land: 7, after: 'astro', say: [
    ['k:Are you looking at it?', 'h:I have a road to walk.', 'k:One minute. It is the moon, Wren.', 'n:You stop and look at it, each of you on your own piece of road. It is a good deal longer than a minute.'],
    ['k:Moon.', 'h:Yes. I see it.', 'n:You stop and look at it, each of you on your own piece of road. It is a good deal longer than a minute.']] },
  { id: 'dog', in: 'late', land: 8, say: [
    ['h:What will you do, after?', 'k:After what?', 'h:Sorrel.', 'k:I shall get a dog. I shall call it Wren. It will do as it is told.'],
    ['h:What will you do, after?', 'k:Mend the roof.', 'h:And after that?', 'n:The flame leans, as if somebody had breathed out beside it.', 'k:It is a big roof.']] },
  { id: 'quilts', in: 'late', land: 8, after: 'burnt', say: [
    ['k:Eleven. I went back and counted. They have all got blankets.', 'h:Thank you.', 'k:I am still going to stop you.', 'h:I know.', 'k:As long as you know.'],
    ['k:They have blankets.', 'h:You went back.', 'k:It was on the way.', 'h:It was not on the way.', 'k:No.']] },
  { id: 'him', in: 'late', land: 9, say: [
    ['k:That is him, out there. That is the one who did it.', 'h:I know.', 'k:I am right behind you for this one. About a mile behind. Hit him.', 'h:And then?', 'k:And then me. One thing at a time.'],
    ['k:I am close.', 'h:How close?', 'k:If you turned round.', 'n:You do not turn round. For once in your life you manage not to.']] },
  { id: 'fish', in: 'after', say: [
    ['k:Where are you off to now?', 'h:North. The road goes on.', 'k:With all the same monsters on it?', 'h:Bigger ones.', 'k:You do know that you could take up fishing.'],
    ['k:You are a long way out.', 'h:The road goes on.', 'k:Supper is at nine. You need not eat it.']] },
  { id: 'four', in: 'after', say: [
    ['h:You can stop checking on me.', 'k:I am not checking. I am bored. Say something.', 'h:Something.', 'k:I taught you that one, and I have regretted it ever since.'],
    ['h:Say something, Wren.', 'k:Something.', 'h:That makes four.', 'n:You can hear him being pleased about it.']] },
  { id: 'elbow', in: 'after', say: [
    ['k:You still drop your shoulder.', 'h:You cannot see me.', 'k:I do not have to.'],
    ['k:Your elbow.', 'h:You cannot see me.', 'k:No.', 'n:You put your elbow down.']] },
  { id: 'goat', in: 'after', say: [
    ['h:What did happen to the goat?', 'k:We said that we would never speak of the goat.', 'h:You speak of it all the time.', 'k:I allude to it. That is different.'],
    ['h:Do you remember the goat?', 'k:Hm.', 'n:It was a fond one. It had a goat in it.']] }];

/* ----- called out in passing. Each pool is gone through before anything in it comes round again ----- */
const b = (S, W) => [S, W];
export const BARKS = {
  before: {
    wake: b(['What was that noise? Was that you?', 'Hit it! No, the other end!', 'Is it a big one? It sounds like a big one.', 'I am not listening. What is happening?', 'Do the one where you duck!', 'Mind your elbow!'], ['Left.', 'Behind you.', 'Feet.', 'Two of them. At least.', 'Breathe. ... Or not.', 'Elbow.']),
    low: b(['Wren? Wren, roll!', 'You have gone quiet. I do not like it when you go quiet.', 'Get out of there! Run! Nobody is looking!', 'Drink something! You have a flask!'], ['Sorrel. Roll.', 'Back. Get back.', 'Flask. Now.', 'Enough. Come away.']),
    dry: b(['Empty? What do you mean, it is empty?', 'You drank all of it? Then run!'], ['Empty? Then run.', 'Out? Get to a fire.']),
    safe: b(['Oh, good. Good. I was not worried. I was doing my hair.', 'Do not do that again.', 'I have bitten through my sleeve. That is coming out of your money.'], ['Good.', 'That was close.', 'Sit down a minute.', 'Do not do that.']),
    streak: b(['How many was that? I lost count. I mean, I was not counting.', 'Show-off.', 'All right, all right, they have got the idea.'], ['That is a lot.', 'Hm. Good.', 'Save some strength.']),
    big: b(['What did you hit it with? A house?', 'Was that the big one? That sounded like the big one falling over.', 'I felt that through the lantern.'], ['Well hit.', 'That was a big one.', 'Good arm.']),
    fell: b(['Stay down! ... No? No. Of course not.', 'You were lying there so nicely.', 'That was very nearly sensible of you.', 'Up again. Honestly. I do not know why I paid for a stone.'], ['Stay down. ... No.', 'Sorrel. Stay down.', 'You were nearly sensible.', 'Again?']),
    hold: b(['That is a very large front door. People who go in at those come out in buckets.', 'Is that an echo? Are you indoors? Whose indoors?'], ['Do not go in there.', 'Mind the stairs.']),
    idle: b(['Have you stopped? Are you sitting down? Oh, please be sitting down.', 'This is lovely. Stay exactly there.'], ['Good. Stay there.', 'Rest.']),
    fire: b(['Is that a fire? Good. Sit by it. For a year.', 'Warm your hands. Are they cold? No, do not tell me.'], ['Good fire.', 'Stay by it.']),
    half: b(['Is that half way? I cannot see anything. Tell me that it is half way.', 'It is cross now. You have made it cross.'], ['Half way.', 'Now it is angry.']) },
  beside: {
    wake: b(['Mine! No, yours. Yours. Very much yours.', 'Back to back! Like the wedding!', 'That one is looking at me.', 'Go on, I will hold your coat.'], ['Left side.', 'Mine.', 'Behind me.', 'Together, then.']),
    low: b(['Behind me! Let me be the big one for once!', 'Wren! Duck! You used to be so good at ducking!'], ['Behind me, Sorrel.', 'Get back. I have it.']), dry: b(['Have mine! No, I drank mine.'], ['Take mine.']),
    safe: b(['You are allowed to duck, you know. Being dead is not a plan.', 'I am all right. Are you all right? I asked first.'], ['All right?', 'Hold still. Your collar.']),
    streak: b(['Six! No, five. One of them was a bush.', 'We are very good at this. It is a bit worrying.'], ['Good.', 'Like old times.']), big: b(['We did that. I would like it written down that we did that.'], ['\u201cHa,\u201d says Wren. You both look surprised.']),
    fell: b(['I said stay down, and you did. For nearly a minute. I was quite moved.'], ['I carried you back.']), hold: b(['After you. No, really. After you.'], ['I go first.']), idle: b(['Are we lost? We could be lost. I do not mind.'], ['No hurry.']), fire: b(['Budge up.'], ['Sit. I will watch.']), half: b(['It is slowing down! Or I am speeding up!'], ['Half way. Breathe. ... Sorry.']) },
  late: {
    wake: b(['On your left! I am not helping!', 'I am not here. You did not hear this. Behind you!', 'They have found you, then. Good. I mean, how dreadful.'], ['Left.', 'Two more.', 'Down.', 'Watch the tall one.']),
    low: b(['You cannot even be dead properly! Roll!', 'It does not hurt, so you do not notice! Move!', 'I have buried you once. I have not got the knees for it.'], ['Up. Get up.', 'Roll, Sorrel.', 'Not like this.']), dry: b(['Then run! Nobody will tell! I will not tell!'], ['Then run.']),
    safe: b(['Good. Right. Carry on losing. I mean winning. I do not know what I mean.', 'Do you mind? I am trying to be angry with you.'], ['Good.', 'You frightened me.']), streak: b(['I taught you that. No, you taught me. Well done, whoever it was.'], ['Still better than me.', 'That is a lot.']),
    big: b(['Show-off. Dead show-off.', 'Very well, that was good. I am still not speaking to you.'], ['Well hit.', 'Hm. Good.']), fell: b(['Stay down. Please. ... It was worth asking.', 'That is one more. Quill will want his hat.'], ['Stay down. Please.', 'No. I know.']),
    hold: b(['Take your time in there. Take all night.'], ['Mind the stairs.']), idle: b(['Go on. Stay there. One hour. For me.', 'Is it comfortable? It sounds comfortable.'], ['You could stay there.', 'No hurry.']), fire: b(['Sleep in. I will not tell anybody.'], ['Rest as long as you like.']), half: b(['Half way! Not that I am on your side!'], ['Half way.']) },
  after: {
    wake: b(['What is it this time?', 'Is it a big one? Describe it.', 'Go for the knees! They never guard their knees!', 'Hit it once from me.'], ['Go on, then.', 'Left.', 'Careful.', 'Feet.']),
    low: b(['Duck! You have been doing this for years! Duck!', 'Do not make me come up there.'], ['Enough. Back.', 'Roll, Sorrel.']), dry: b(['You never pack enough. Run!'], ['Then run.']), safe: b(['I have seen tidier.', 'You are doing that on purpose now.'], ['Good.', 'Hm.']),
    streak: b(['That is my brother, that is.', 'Leave some for the other people.'], ['That is my sister.', 'Good.']), big: b(['Bring me its hat.', 'It went down like a wardrobe. I heard it from here.'], ['Big.', 'Well hit.']), fell: b(['How was it? The same as ever?', 'Up you get. Supper.'], ['Up.', 'Again. Slowly.']),
    hold: b(['Another front door. You could simply knock.'], ['Mind the stairs.']), idle: b(['Say something. The house is very quiet.'], ['Still there?']), fire: b(['Good. Take your boots off. Somebody should.'], ['Good fire.']), half: b(['Half way! Do you want a sandwich?'], ['Half way.']) } };

/* ----- the ten who took a piece. The two know every one of them. [when it begins, when it is over] ----- */
export const LORDS = {
  mire: b(['That is Mother Mire! She delivered you! Be polite. ... And do not let her get hold of your feet.', 'Is she... Was it quick? No. Do not tell me.'], ['She delivered us both. Mind your feet.', 'Was she in pain?']),
  warden: b(['He has been awake for a very long time. Do not shout at him. Hit him, if you must, but do not shout.', 'Is he sitting down? He did so want to sit down.'], ['He has not slept. Be quick.', 'He can sit down now.']),
  bell: b(['Hands over your ears! No, then how will you... One hand over your ears!', 'It has stopped. I could hear it from here, and it has stopped.'], ['Cover your ears.', 'It has stopped.']),
  eel: b(['Get off the ice get off the ice get OFF THE ICE', ''], ['Off the ice, Sorrel! Off the ice!', '']),
  dim: b(['Wren, do not listen to him. Whatever he says. Please.', ''], ['Do not listen to him.', '']),
  bellows: b(['He was a doctor. He had a very kind voice. Mind the bellows.', 'Listen. There is nothing breathing here now but me.'], ['He was a doctor, once. Left side.', 'Listen. Only one of us is breathing.']),
  wright: b(['', ''], ['', '']),
  astro: b(['He was the only one of them who was not sad. I rather liked him. Watch out for the stars.', 'What did he tell you? Wren? What did he tell you?'], ['He talks. Hit him while he talks.', 'What did he say to you?']),
  pilgrim: b(['He went back in for every one of them. That is the trouble with him.', 'One more. One more, and it is him.'], ['He went back for them. Every one.', 'One left.']),
  tide: b(['That is him. Hit him. Hit him from me.', ''], ['That is him, Sorrel. For the road.', '']) };
export const AGAIN = b(['Oh, not this one again.', 'You would think that they would learn.', 'You know how this one goes.'], ['Again.', 'You know this one.']);

/* ----- the people of the camp, about what has just been done: [Brannoch, Odda, Quill] ----- */
export const DEEDS = {
  tide: ['He has gone under, then. The king. Did he say that he was sorry? No. They do not.', 'There is a line on the sea. Brannoch told me about it. He had to stop half way through.', 'The king is dead. He would be furious.'],
  pilgrim: ['I caught myself whistling. I would like it kept quiet.', 'Sing with me or sit further off, dear. Those are the choices.', 'My neck is bad for singing. I hummed.'],
  astro: ['That is a big moon. Somebody ought to oil it.', 'What is it like? The moon. Go on. I have all night, and so has it.', 'He told you when, then. The fiftieth. I can count, you know. I prefer not to.'],
  wright: ['That scarf is red. It was red the whole time. I had been calling it the grey one.', 'They have been telling me the colours. I made them do green twice.', 'It turns out that I have been wearing a yellow coat. Nobody said a word. Nobody.'],
  bellows: ['I slept. First time in a month and a half. I dreamed about bread.', 'Everybody slept. I sat and listened to it. It was like the sea.', 'I had a dream. I was alive, and late for something. Dreadful.'],
  dim: ['So. You know, then. ... I made you a stool. That is all I have. A stool.', 'There is blossom on that old tree. I could smell it from here. He would have liked that, the little boy.', 'Welcome to the club. There is no badge. I am working on a badge.'],
  eel: ['You are wet. Sit there. No, do not tell me how long you were under. Do not.', 'The tide is moving again. I can hear it thinking.', 'Is there any of that eel left? I ask as a man with a pie dish.'],
  bell: ['Three hundred hammers, and then none. I heard them stop. You do not know how loud a thing is until it does.', 'I counted them home, dear. Three hundred, and one who was late.', 'The pie is pie. That is all I am prepared to say.'],
  warden: ['That was my dad. You will have worked it out. Thank you for letting him sit down.', 'Let Brannoch be tonight. Ask for more soup. It helps him.', 'Eleven boats in, and everybody on them wants a hat. I am not smiling. This is my other face.'],
  mire: ['She pulled me into the world by the feet, that woman. So I am told. I would have liked to thank her.', 'She had warm hands. I hope somebody warmed them for her, at the end.', 'Smell that? Rain. I have been selling it in jars.'],
  doors: ['Two hundred of them, out on the grass. I have soup for sixty. Has anybody got a bigger pot?', 'A small girl brought me a turnip. She had carried it the whole way. I ate it, dear. All of it.', 'They have had nothing but turnips since the longest night. I sold them eleven pies, and I feel dreadful about the price.'],
  burnt: ['Eleven people out of a cellar. The pair of you. I am not saying anything. I am going to hit this anvil for a bit.', 'You went in together, and neither of you asked the other first. There, you see.', 'Eleven! And one of them owes me money. Thank you.'],
  works: ['So you have found your {sis}. How was {hers} footwork?', 'You have met {her}, then. How did {she} sound? ... Yes. I thought so.', '{She} hit you all afternoon, and there is not a scratch on you. I would not think about that. I would buy a hat.'],
  epic: ['Let me see that. ... I could not have made that. I am going to go and stand over there.', 'You are carrying something that hums, dear. It is in a good mood. Keep it that way.', 'I will give you four Glints for it. No? It was worth asking. Five.'],
  close: ['There is a dent in you the size of a plate. Sit still.', 'That was a near one. I could hear you not mentioning it.', 'It nearly had you, did it? I had money on you. I had a little on it as well. One has to be sensible.'],
  streak: ['How many in one go? No, do not tell me. I will have to sharpen it again.', 'They went down like skittles, dear. I did enjoy that.', 'That many without stopping! Do you do weddings?'],
  big: ['You have hit something hard. The edge has turned in three places. Good.', 'Something large went down out there. My feet told me.', 'I heard it fall. I had sold its boots before it landed.'],
  back: ['You have been away. I kept your place on the log. I told people that there was a wasp.', 'There you are. The fire has been asking after you.', 'We thought that you had gone off us. I had divided up your things. Here are your things.'] };
export const PEOPLE = ['smith', 'odda', 'peddler'], NAMES = { smith: 'Brannoch', odda: 'Odda', peddler: 'Quill' };

/* ----- what they say to one another when they think that nobody listens. from, to: how far the story is (stage in staydown.js) ----- */
export const CHAT = [
  { id: 'lantern', from: 0, to: 2, say: ['peddler:That one talks to the lantern.', 'smith:People talk to all sorts of things.', 'peddler:It answers.', 'smith:Eat your soup.'] },
  { id: 'miss', from: 0, to: 2, say: ['peddler:What do you miss the most?', 'smith:Shadows. You always knew where you were with a shadow.', 'odda:I miss being told that it was a nice day. I never had to check.'] },
  { id: 'tell', from: 0, to: 2, say: ['smith:Somebody ought to tell {N}.', 'odda:Tell {N} what, dear? {N} is standing right there.', 'smith:That there is soup.', 'odda:There is no soup.', 'smith:Then I had better make some.'] },
  { id: 'cluck', from: 0, to: 4, say: ['odda:Your pack is moving, Quill.', 'peddler:No it is not.', 'n:From inside the pack, very quietly, somebody clucks.', 'peddler:That is my stomach.'] },
  { id: 'bet', from: 0, to: 2, say: ['smith:What are you on, then?', 'peddler:I have no idea what you mean. Nobody is counting anything.', 'smith:Good. Nor am I.', 'peddler:Four.', 'smith:Five.'] },
  { id: 'cold', from: 0, to: 2, say: ['smith:{N} has not got a coat on.', 'peddler:No.', 'smith:It is snowing on the hill.', 'peddler:Yes.', 'odda:How lovely the fire is tonight. Let us all talk about the fire.'] },
  { id: 'bare', from: 3, to: 5, say: ['smith:{N} laid the fire tonight, without being asked.', 'peddler:With bare hands.', 'smith:With bare hands.', 'odda:It is a good fire.'] },
  { id: 'soap', from: 3, to: 6, say: ['peddler:It is not so bad, being dead. You save a fortune on soap.', 'smith:We had noticed.'] },
  { id: 'roof', from: 3, to: 5, say: ['peddler:What would you do, if it came up tomorrow?', 'smith:Mend the roof in daylight. See how bad it is.', 'peddler:I meant about me.', 'n:Brannoch stirs the soup for some time.', 'smith:I know what you meant.'] },
  { id: 'name', from: 3, to: 6, say: ['odda:Say my name, Brannoch.', 'smith:What for?', 'odda:Practice.', 'smith:Odda.', 'odda:With feeling, dear. I might be a long way down.'] },
  { id: 'nine', from: 5, to: 5, say: ['odda:Nine.', 'smith:Do not.', 'odda:I only say that it is a nice number, dear.', 'smith:It is a number.'] },
  { id: 'feed', from: 5, to: 6, say: ['peddler:If it comes up, somebody will have to feed the rooster.', 'smith:You said that it was your stomach.', 'peddler:Then somebody will have to feed my stomach.'] },
  { id: 'laugh', from: 6, to: 6, say: ['odda:Somebody laugh. I like to know where everybody is.', 'n:Brannoch does his best. It is not a good laugh, but it tells her where he is.'] },
  { id: 'hats', from: 6, to: 6, say: ['smith:How many hats is that now?', 'peddler:All of them.', 'smith:What do you mean, all of them?', 'peddler:I mean that there are no other hats.'] }];
