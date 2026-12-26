// name, answer shown in the quiz, line on the result
const G26=[
['It was a lot.','#ffd36b','Busy One','It\'s Monday morning. What\'s happening?',[
 ['Tired One','I\'m still tired from last Monday.','You kept going, even when you were exhausted.'],
 ['Busy One','I\'m doing four things at once.','You did everything, mostly at the same time.'],
 ['Coffee One','I\'m on my third cup.','You ran on coffee all year.'],
 ['Last-Minute One','It\'s due in ten minutes. I just started.','You started late, and somehow it still got done.'],
 ['Broke One','I\'m checking my bank balance with one eye closed.','You had big plans and a small bank balance.']]],
['Loud, inside my head.','#88daff','Overthinker','It\'s 2 a.m. and you are awake. Why?',[
 ['Overthinker','I\'m thinking about something I said in March.','You thought about it, then you thought about it again.'],
 ['Worrier','I\'m sure something will go wrong.','You worried about things that never happened.'],
 ['Crier','A video about a dog made me cry.','You cried when you needed to, and you felt better after.'],
 ['Lost One','I don\'t know what I\'m doing with my life.','You were not sure where you were going, but you kept going.'],
 ['Planner','I\'m writing a list for tomorrow.','You had a list for everything.']]],
['Quiet, and I liked it.','#ff8d7a','Homebody','You have a free Saturday. What do you do?',[
 ['Homebody','Blanket. Tea. Nowhere to be.','You got invited out, but you were happier at home.'],
 ['Quiet One','I see one friend, or nobody.','You did not say much, but you noticed everything.'],
 ['Dreamer','I imagine a completely different life.','You spent a lot of the year imagining a different life.'],
 ['Patient One','I wait. Something good is coming.','You waited longer than most people would.'],
 ['Snacker','I check the fridge. Then I check it again.','You had “just a small snack” all year long.']]],
['Mostly on my phone.','#f8add2','Scroller','Your phone lights up. What do you do?',[
 ['Late Replier','I reply. Three days later.','You meant to reply. You just forgot.'],
 ['Group Chat Ghost','I read everything and say nothing.','You read every message and answered none of them.'],
 ['Scroller','I look for one minute. An hour passes.','You said “one minute” and an hour passed.'],
 ['Online Shopper','My parcel is here. I forgot what I ordered.','You bought it because it was on sale.'],
 ['Night Owl','I answer. It\'s 3 a.m.','You were wide awake when everyone else was asleep.']]],
['I was there for everyone.','#4fb573','Helper','A friend calls you for help. What do you do?',[
 ['One Who Always Says Yes','I say yes before they finish asking.','You said yes to everyone except yourself.'],
 ['Helper','I\'m already on my way.','You helped when people needed you, and they remember.'],
 ['Strong One','I carry it, and I don\'t mention mine.','You took care of everything, and nobody saw how hard it was.'],
 ['Funny One','I make them laugh first.','You made everyone laugh, even on your bad days.'],
 ['Survivor','I tell them I got through worse this year.','You got through hard things that most people did not see.']]]];
// name, answer, line on the result, sentence used when two people match
const G27=[
['Peace','Someone calm',[
 ['Calm One','I stopped rushing.','You will think first and answer later.','stays calm'],
 ['Rested One','I slept eight hours. Often.','You will sleep well and not feel guilty about it.','knows when to stop'],
 ['Healthy One','I took care of my body.','You will finally look after yourself.','eats the vegetables'],
 ['Gardener','I started small and watched it grow.','You will start something small and give it time to grow.','is patient'],
 ['Runner','I kept going, even on slow days.','You will keep going, one step at a time.','keeps going']]],
['Courage','Someone brave',[
 ['Brave One','I did the thing that scared me.','You will be scared, and you will do it anyway.','goes first'],
 ['One Who Speaks Up','I said what I really think.','You will finally say what you think.','says it out loud'],
 ['Confident One','I stopped saying sorry for being me.','You will walk in like you belong there.','walks in like they belong'],
 ['Famous One','People know my name now.','People will notice you, and you will enjoy it.','gets the attention'],
 ['Boss','I\'m in charge of my own life.','You will make your own decisions.','makes the decisions']]],
['Fun','Someone fun',[
 ['Fun One','I went to more parties.','You will be the reason people stay late.','brings the party'],
 ['Happy One','I laughed every day.','You will find something good in every day.','sees the good side'],
 ['Dancer','I danced, even when people looked.','You will dance, even when people are looking.','starts dancing'],
 ['Traveler','I used my passport.','You will go to the places you saved on your phone.','books the tickets'],
 ['Free One','I let go of what was heavy.','You will let go of something that has been bothering you.','lets things go']]],
['Love, and a little luck','Someone kind',[
 ['One in Love','I found my person.','You will love someone, and it will be easy.','brings the love'],
 ['Kind One','I was gentle, even on bad days.','You will be kind, to other people and to yourself.','checks on everyone'],
 ['Good Friend','I was there for my friends.','You will be the friend everyone needs.','always shows up'],
 ['Cook','I fed the people I love.','You will feed everyone, and they will come back.','makes the food'],
 ['Lucky One','Somehow, it all worked out.','Things will go your way for once.','brings the luck']]],
['Progress','Someone who gets things done',[
 ['Rich One','I saved real money.','You will check your balance and smile.','pays for dinner'],
 ['Learner','I learned something hard.','You will get good at something new.','reads the instructions'],
 ['Focused One','I finished what I started.','You will finish what you start.','gets it done'],
 ['Early One','I was on time. Every time.','You will be there before everyone else.','is always on time'],
 ['Creative One','I made something that is mine.','You will finally make the thing you keep talking about.','has the ideas']]]];
// closing line for two groups together
const PAIR={
'00':['Your year will be quiet, and you will love it.','You will not have one loud argument all year.','You will cancel plans together, and nobody will be hurt.'],
'01':['One of you jumps in. The other reads the instructions first.','You will be brave together, and still get enough sleep.','One of you will forget the keys, and the other will have them.'],
'02':['You will have fun and still be home by ten.','You will always leave the party at the right time.','You will dance all night, and also drink enough water.'],
'03':['You will look after each other well.','You will both ask “did you eat?” first.','There will always be an extra blanket.'],
'04':['You will get far, and you will not burn out.','You will get a lot done, with plenty of breaks.','You will make big plans, and also take naps.'],
'11':['Nobody will be able to stop you.','Somebody should warn your group chat.','You will both want to go first. Good luck with that.'],
'12':['You will have the best stories of the year.','It will start with “what if we just go?”','You will book the trip first and plan it later.'],
'13':['You will be honest with each other, and still be friends.','You will argue, and then you will eat cake.','You will stand up for each other.'],
'14':['If you start something together, it will happen.','You will say “why not?” and actually do it.','You will press send before you feel ready.'],
'22':['Someone should tell the neighbors now.','Nobody will go home early.','One of you has to be the responsible one. Good luck.'],
'23':['Everyone will want to sit at your table.','There will be food, and there will be dancing.','You will never forget a birthday.'],
'24':['You will work hard and celebrate properly.','You will finish the work, then book the table.','You will meet the deadline and still make it to the party.'],
'33':['You will both say “no, you go first” all year.','You will argue about who pays, and both will pay.','You will both cry at the airport.'],
'34':['You will make something good, and share it.','There will be a plan, and there will be lunch.','You will get it done, and everyone will be invited.'],
'44':['You will be done by February.','You have already made a list about this.','You will share a calendar, and you will love it.'],
same:['Two of the same. Good luck to everyone else.','You are basically the same person.','You will agree on everything, and it will be strange.']};
