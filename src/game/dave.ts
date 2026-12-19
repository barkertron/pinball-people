// The first Contestant's lines.

export const DAVE = {
    name: 'Dave',
    launch: ['Here we go again.', 'Mind the bumpers.', 'Not the face.'],
    bigHit: ['OOF!', 'My back!', 'Was that a tooth?', 'I felt that yesterday too.'],
    ramp: ['WHEEEE!', 'I can see my house!'],
    bank: ['Did I do that?', 'Cha-ching.'],
    drain: ['Down the hole.', 'Tell them I was brave.', 'Ow. Floor.'],
    grumpy: ['Whatever.', 'Do your own flipping.', "I'm not in the mood."],
    beer: ["Now you're talking.", 'Cheers, boss.'],
    patch: ['Easy with the bandages.', 'Good as new. Ish.'],
    fine: ['All right, boss?', 'Could be worse.'],
    sore: ['Everything hurts.', 'Is my arm on backwards?'],
    sad: ["What's the point?", "I'd kill for a beer."],
    broke: ['No Scrip, no worries. I will walk it off.']
};

export const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];
