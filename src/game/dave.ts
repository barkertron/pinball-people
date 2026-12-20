// The first Contestant's lines.

export const DAVE = {
    name: 'Dave',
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
