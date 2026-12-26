// what a tap on somebody on the map says about them: one line from how their 2026 went, one from what they want in 2027.
// The number is the question. Nothing sad, nothing about love lives, and nothing they typed
const SAID={
1:['Stayed up thinking about something they said months ago.','Said “one more video” at 1 a.m. It was not one more.','Started everything the night before it was due.','Was usually still out at 2 a.m.','Was asleep by 10.'],
2:['Goes right away when a friend calls.','Says yes first, then checks if they are free.','Makes you laugh, then helps you.','Will reply in three days.','Tells friends what they really think.'],
3:['Spent their free Saturdays doing nothing.','Had a plan for every free Saturday.','Tried something new on their free Saturdays.','Did not get one free Saturday in 2026.','Looked at their phone until it was dark outside.'],
5:['Spent their money on coffee. Mostly.','Spent their money on snacks. No regrets.','Bought things because they were on sale.','Spent their money on gifts for other people.','Paid the bills. The end.'],
7:['Wants peace in 2027. Has muted three group chats.','Wants to be brave in 2027. Starting Monday.','Wants more fun in 2027. Is free on Friday.','Wants a little luck in 2027. A lot is also fine.','Has plans for 2027. There is a list.'],
8:['Wants less time on their phone.','Wants to stop saying yes when they mean no.','Wants to stop rushing.','Wants to be less scared of new things.','Wants to worry less about money.'],
9:['Plans to finish something hard.','Plans to go somewhere new.','Plans to drink more water. Has bought the bottle.','Plans to travel lighter.','Plans to be there for their family and friends.'],
10:['Would use an extra hour to sleep.','Would use an extra hour to make something by hand.','Would use an extra hour to see people they like.','Would use an extra hour on their own project.','Would use an extra hour to dance in the kitchen.'],
11:['Walks into a party and likes the attention.','Gets to the party before anyone else.','Sits with the person nobody is talking to.','Always has a seat saved for them.','Goes to a party and finds the free cake.']},
saidOf=c=>typeof c=='string'?c.split(',').map(q=>{const[k,i]=q.split('.');return SAID[k]?.[i]}).filter(Boolean):[];
