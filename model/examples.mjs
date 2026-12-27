// Training messages for the message desk. All of them are invented.
// {o} order number, {d} day, {t} time, {a} address, {i} thing, {m} amount. The trainer fills these in.
export const EXAMPLES = {
  track: `where is my order
where's my delivery {o}
has {o} left the warehouse yet
can you tell me where the truck is right now
I'm still waiting for my {i}, any idea when it gets here
what time will {o} arrive
is my parcel out for delivery
the tracking page hasn't moved since {d}
any news on order {o}
I ordered a {i} last week and haven't heard anything
when should I expect the {i}
your website says out for delivery but nothing has come
how far away is the driver
could I get an update on my shipment please
is it still coming {d}
my delivery was meant to be here by {t} and it isn't
no sign of the van yet
status of {o}?
I need to know the arrival time of my {i}
did my order ship
the tracking link does not work, where is {o}
how many stops before mine
it says delivered but I have nothing here
order {o} shows delivered, there is no parcel at my door
hello, just checking on the {i} I bought
has the driver got lost
still nothing, it was due {d}
will it be here before {t}
what is the current location of {o}
when is it coming
is anyone coming with my {i} or not
I've been sitting by the window since {t}
your van drove past and didn't stop
which day will the {i} get to me
do you know where my things are
is the shipment stuck somewhere
been waiting all morning, nobody came
how long does it usually take to arrive
the app shows the driver two streets away for an hour
please confirm that {o} is on its way
was it shipped yesterday
my {i} never showed up
it's late, what is happening
did somebody sign for {o}? I don't have it
can I follow the truck on a map
haven't received the {i} yet
my neighbour got hers, where's mine
I'm at home, is the driver near
the store says you have my {i}, do you
has it reached your depot
it was supposed to be here {d}
is the {i} still at the warehouse
the parcel seems to be lost
got a notice that {o} arrived but there is nothing outside
how soon will the guys be here
any update would be nice
nobody has contacted me about my {i}
should I keep waiting or go to bed
when does the truck leave
I want to know if it will come today
what's the ETA
eta please {o}
{o}?
current status of my shipment
where is the truck
is the driver running late
has it been dispatched
when will my {i} be here
what time is the driver coming
what time today
roughly what hour will you be here
I expected the {i} {d} and it is still not here
it should have been here by now
supposed to come {d}, never arrived
delivery is late
you're two hours late
did it leave yet
where are you guys
how do I track my parcel
is my order lost
no delivery came today
I was home the whole day and no one rang
can I get an update
any progress on {o}
checking in on my order
has my {i} been picked up from the store
marked as delivered but not received
your system says delivered, that is not true
someone else must have got my parcel, it's not here
how much longer
is it on the road already
is it coming today or tomorrow
will I get my {i} this week
the last scan was three days ago
the tracking number gives no result
where did you leave my parcel
is there a delay
please tell me what is going on with {o}
are you still coming
I'm expecting a package, has it left`,
  time: `can you deliver on {d} instead
I won't be home {d}, can we change the day
please move my delivery to {d}
could the driver come after {t}
I need to reschedule {o}
is there an evening slot
can we push {o} back to next week
{d} at {t} doesn't work for me anymore
I have to go out, can it come before {t}
please hold the {i} until {d}
can I pick another time for the delivery
we are closed on {d}, please come {d}
change the delivery time to {t} please
is it possible to get it earlier
could you bring the {i} in the morning rather than the afternoon
I'd like to postpone order {o}
we are on holiday until {d}, deliver after that
something came up and I can't be there {d}
nobody will be in at {t}, try later in the day
can the slot be moved by two hours
swap my slot from {d} to {d}
I need a different date
bring it forward to {d} if you can
don't come {d}, come {d}
is a weekend delivery possible for {o}
I'll be at work until {t}, can you come afterwards
could you delay the delivery a few days
I missed the driver, can he try again {d}
please rebook my delivery
what other days are free
{d} suits me better
we need it sooner than {d}
is before {t} possible
can you wait with the {i} until we have moved in
I'm away that week
that day is a holiday here, what about the day after
could we make it an hour later
mornings are better for me
the builders are late so please bring the {i} next month
I have an appointment at {t}, can the driver come earlier
nobody was home when you came, please try again
can you hold on to it for a week
I'm working that day, is {d} open
let's say {d} between 2 and 4
please don't come before {t}, we open late
we would like a shorter time slot
can it be the same day
I want to choose the delivery day myself
move it up please, we need the {i} for an event
the earliest you have please
can you store it until the end of the month
is late evening an option
my flight lands {d}, any time after that is fine
the date you gave me is impossible
can someone come during lunch
how about the weekend
I'd rather have it on {d}
delay {o} until I call you
is there anything free this week
we changed our plans, come {d} not {d}
reschedule
can we reschedule
different day please
change the date
cancel {d} and come {d} instead
{d} doesn't suit us
not available {d}
I can't be home before {t}
only after {t} please
only free on {d}
could you make it {t}
come back later today
please try again tomorrow
a later slot would be better
an earlier slot would be better
we need more time, deliver in two weeks
can you deliver at night
do you deliver on Sundays
move {o} to {d}
switch the delivery to {d}
hold my order until I'm back
put the delivery on hold
postpone by a week
we're travelling, back on {d}
I'm in hospital until {d}, please wait
between {t} and {t} works for us
the shop is closed in the morning
nobody can receive it {d}
earliest possible date please
can I have it a day earlier
my wife is home from {t}
the slot you gave me overlaps with work
pick a new time
I'd like a morning delivery
afternoon please
missed delivery, want a new one
can you redeliver {d}
is tomorrow possible
make it next month
any chance of a same day delivery`,
  address: `I moved, please send {o} to {a}
the address on my order is wrong
can you change the delivery address to {a}
I typed the wrong street number
please deliver to my office instead, {a}
the postal code is missing on {o}
new address: {a}
I put my old address by mistake
can {o} go to my neighbour at {a}
ship it to {a} not to my house
my unit number is 4 and I forgot to add it to the order
we changed offices, the new one is {a}
could you send the {i} to my mother's place, {a}
the city is wrong on the label
update where {o} is going please
it should go to {a}
deliver to a different location please
I gave you the wrong apartment
the order has my billing address but I want it somewhere else
is it too late to change where it goes
redirect my parcel to {a}
please correct the street name, it is {a}
I don't live there anymore
our shop has a new address
send it to the store on {a} instead
the house number should be 48 not 84
can I have it delivered to a pickup point
I need to fix the shipping address on {o}
different destination for order {o}: {a}
wrong address!! please change it
this is going to the wrong house
I live on {a} now
my building number is missing
it's apartment 7, not 17
we have moved to {a}
can you bring it to my work
send it to my daughter's flat at {a}
your map has our old location
the label has a mistake in the street
please deliver to the warehouse, not the shop
I used the wrong address when I ordered the {i}
the right one is {a}
I'm staying with friends this month, bring it there
there are two streets with that name, ours is in the east end
the zip code is not right
can {o} be sent to another branch
we left that office last year
the town is spelled wrong
deliver it next door to number 14 instead of number 12
I want the {i} at my new house
change destination please
the form cut off my suite number
bring it to the hotel I am staying at
the order was made with my parents' address
can the drop off be somewhere else
that address does not exist anymore
the unit is B not D
you wrote the street wrong, it's {a}
I have just moved house
please use my home address and not the office
change of address
new address for {o}
wrong street
wrong house number
wrong city on the order
wrong postal code
my address changed
I have a different address now
please update my address
the address you have is old
deliver to {a} instead
send it to {a}
it needs to go to {a}
the correct address is {a}
I live at {a}
our office moved to {a}
my apartment number is 305, please add it
missing suite number
I forgot the unit
can you send it to a friend's house
send it to my work address
deliver to another address
reroute {o} to {a}
the destination has to change
ship to our second location
I entered the address wrong
there's a typo in my address
the street name is misspelled
it's Avenue and not Street
you're sending it to the wrong place
is the address on my order correct
which address do you have for me
I moved last week
we are moving on {d}, use the new address
the previous tenant lives there, not me
that's my old place
drop it at my sister's house, {a}
the label shows another town
can I change where you deliver it
to {a} please, not the one on file`,
  damage: `the {i} arrived broken
one of the boxes was crushed
{o} came with a big scratch on it
the glass is smashed
my {i} is damaged, what now
the box was wet and everything inside is ruined
there is a dent in the side of the {i}
half the plates were in pieces
the driver dropped the {i} and it cracked
it doesn't turn on, I think it broke on the way
the packaging was ripped open
I opened {o} and the corner is chipped
two of the six items are broken
the leg of the {i} snapped off
the medicine arrived warm
the food had thawed when it got here
it leaked all over the box
I have photos of the damage to the {i}
the screen has a crack in it
the {i} was in terrible condition
your driver scratched my wall with the {i}
the door frame got damaged during the delivery
everything was shattered
the {i} is bent and can't be used
it came torn
bottles broke inside the parcel
the mirror in {o} is cracked
what do I do with a broken {i}
the seal was broken when I received it
my delivery got destroyed
there's a hole in the {i}
the {i} came apart when we unpacked it
it's dented and scratched
broken glass inside the carton
the box fell and now the {i} rattles
something is leaking from the package
the lamp shade is squashed
arrived smashed to bits
my vaccines were left in the sun
the milk was warm
your movers broke our railing
one leg is missing a piece, it must have been hit
the {i} worked before you moved it
the parcel was soaked by the rain
it has marks all over
the handle came off
the corner is all bent
the cardboard was open and things are cracked
the top is split
they banged the {i} into the wall and chipped the paint
three plates are in pieces
not in one piece
the wood is cracked
the {i} makes a strange noise since delivery
the fridge no longer cools after the move
see photos, it is ruined
the frozen fish was soft
the fabric is torn and dirty
the driver threw the box and now it's broken
it arrived in bad shape
broken
it's broken
arrived damaged
damaged in transit
damaged box
the {i} is cracked
the {i} is scratched
the {i} has a dent
the {i} doesn't work
the {i} won't switch on
the {i} is wet
water damage
the glass broke
smashed screen
the package was crushed
the contents were broken
the {i} is ripped
stains on the {i}
the {i} was dropped
your driver broke my {i}
the movers damaged the floor
they scratched the floor with the {i}
a hole in the wall from the delivery
the medicine was not refrigerated
the ice cream melted
the frozen goods arrived warm
everything spilled
bent frame
parts are snapped
the drawer is broken
I want to report damage
damage claim for {o}
how do I claim for a broken {i}
it fell apart
it was in pieces when I opened it
the box was open and the {i} is chipped
the side is caved in
the plug is broken
shattered mirror
the plants arrived dead`,
  bill: `I was charged twice for {o}
can I get an invoice for order {o}
why is there a {m} fee on my bill
the amount on the invoice is wrong
please send me a receipt
you billed me {m} but the quote was {m}
how do I pay for {o}
my card was declined
I need the invoice with our company name on it
there is an extra charge I don't recognize
what does delivery cost
I paid already, why do I get a reminder
do you accept bank transfer
my discount wasn't applied
can you send the bill to accounting
what is the {m} on my statement
the tax looks wrong on {o}
I need a copy of last month's invoices
how much do I owe you
the price changed after I ordered
can I pay when it arrives
you took {m} from my account
where can I find my receipt for the {i}
is the fuel surcharge refundable
please add our purchase order number to the invoice
payment for {o} did not go through
I can't download the invoice
two payments of {m} left my bank account
do I have to pay for a second delivery attempt
how much is it to ship a {i}
can you break down the costs
why is it so expensive
my bank shows the same payment twice
please send the paperwork for our taxes
what is this fee for
the quote said {m}
I was told delivery was free
does it cost more on a weekend
what would you charge for a {i}
can I get a price for shipping a {i} to Ottawa
we pay by cheque, is that fine
I think I overpaid
the invoice has the wrong company name
where do I enter my coupon
the credit card page gives an error
my account shows a balance of {m}
is tax included
can we pay monthly
I got a reminder but it is paid
do you offer discounts for schools
please resend the bill
I need proof of payment
an unknown charge of {m} from you
we need a statement for last year
your prices went up without notice
can I split the payment
I have not received an invoice
the sum is not what we agreed on
how much extra for the third floor
I want to update my credit card
invoice please
receipt please
I need an invoice
I need a receipt
send me the invoice for {o}
wrong amount charged
double charge
overcharged
charged too much
charged {m} by mistake
extra fee of {m}
what is this charge
how much does it cost
how much is delivery
what's the price for a {i}
price list please
quote for moving a {i}
do you take credit cards
can I pay cash
payment failed
how can I pay
I want to pay my bill
my payment was rejected
promo code doesn't work
discount code not accepted
is there a student discount
the total is wrong
the tax number is missing
tax receipt
the bill is higher than the quote
why did the price go up
I already paid this invoice
when is my payment due
late fee
please change the name on the invoice
send invoices to our finance team
what does express cost
delivery fee question
is delivery free over {m}
your invoice has an error`,
  access: `the buzzer is broken, please call me when you arrive
the door code is 4417
leave the {i} with the concierge
please use the back entrance
the gate closes at {t}
there is no elevator, we are on the third floor
ring the bell twice
leave it on the porch if nobody answers
the truck won't fit in our street, park on the corner
there's a loading dock behind the building
beware of the dog
please don't ring, the baby is asleep
call my phone, the intercom doesn't work
put {o} in the garage, the side door is open
you need a badge, ask at reception
the driver should come through the alley
access code for the building is 0921
deliver to the second door on the left
is it ok if you leave it with my neighbour if I'm out
our dock only takes trucks under four metres
the stairs are narrow, bring two people for the {i}
instructions for the driver: blue door, ground floor
hide the parcel behind the plant pot
the entrance is on the other side of the building
security will let you in, say it's for unit 12
please knock loudly
where can the driver park
the key is with the shop next door
can your driver carry the {i} upstairs
note for the driver: road work in front of the house
intercom is out of order
we are the last house on the road
the lift is broken so use the stairs
ask for me at the desk
large trucks cannot turn on our street
pin for the gate is 5530
just leave it in the hallway
if nobody is there leave it behind the fence
please close the gate so the cat stays in
two people are needed to carry the {i} up
the receiving door is on the left side
you can park in the visitor spot
the path is slippery
my husband will be there to take it
give it to the guard
my roommate can sign for it
your navigation will be wrong, take the second exit
please wear shoe covers
no doorbell, just knock
we are above the bakery
come around the back
the porch light is off, look for the red mailbox
the code changed, it is now 3141
there's construction, enter from the north side
the elevator needs a key, get it from the office
drop it at the side entrance
the ramp is behind the building
it's a basement apartment, stairs on the right
text me when you are outside
the baby sleeps so please be quiet
door code 5521
gate code is 8830
buzzer 12
buzz 304
call when you arrive
call me from outside
text when you get here
knock, don't ring
use the side door
use the back door
use the loading dock
leave it at the door
leave it with the neighbour
leave it at reception
leave it in the lobby
leave at the front desk
put it under the porch
put it in the shed
doorman will take it
concierge can accept it
my son will be home to receive it
third floor, no elevator
fourth floor, narrow stairs
elevator is broken, take the stairs
steep driveway
the driveway is icy
street is closed, park around the corner
no parking in front
you can park behind the house
the truck is too big for our lane
low bridge on the way
the dog bites
dog in the yard
cats must stay inside
the entrance is at the back
entrance is on {a}
it's the red house
the house with the green door
need help carrying it upstairs
instructions for delivery`,
  return: `I want to send the {i} back
how do I return {o}
I'd like a refund
can you pick up the {i}, I don't want it anymore
I ordered the wrong size
please cancel order {o}
the {i} is not what I expected, I want my money back
is it free to return something
I changed my mind about the {i}
you sent me the wrong item
I got a {i} but I ordered something else
where do I get a return label
how long do I have to send it back
cancel it please, I no longer need it
can I exchange the {i} for a bigger one
collect {o} from my house please
it doesn't fit, can I return it
I received two, I only need one, please take one back
when will I get my refund for {o}
I dropped off my return {d}, where is the money
the colour is wrong, I want to swap it
stop the order, I bought it by accident
what is your return policy
I'd rather give it back
arrange a pickup for a return please
can I still cancel {o}
I refuse the delivery, send it back
do I need the original box to return the {i}
I don't need the {i} after all
return request for order {o}
I don't like it, please take it back
it's too small
take the {i} away please
I found it cheaper somewhere else, please cancel
wrong model, I asked for the big one
this is not my package
how do I give it back
still waiting for the money from my return
can I swap it for another colour
you delivered someone else's {i} to me
we ordered four and got five
is there a fee for sending it back
I no longer want the {i}
don't bother coming, I don't want it
do you refund the shipping
can the driver take back the old {i}
what if I change my mind
I'd like to undo my order
it looks different from the picture
can I keep one and return the other
who pays for the return
how long does a refund take
the {i} doesn't suit the room
please collect the {i}, it's the wrong one
this was a duplicate order
I need a label to send this back
I got the wrong colour
we don't need it any longer, cancel
can I get my deposit back
am I still allowed to return it after 30 days
cancel
cancel my order
please cancel {o}
cancel the {i}
cancel the delivery, I don't need it
I want to return it
return the {i}
return label please
send it back
take it back
pick it back up
refund please
I want a refund
where is my refund
refund for {o}
refund not received
exchange please
exchange for another size
swap for a different model
wrong item
wrong colour
wrong size
received the wrong {i}
got the wrong parcel
this belongs to someone else
not what I ordered
I ordered a {i} and got a {i}
one too many
too many boxes, please pick one up
don't want it
don't need it anymore
changed my mind
I made a mistake, stop this order
can I still return
how do returns work
return policy
return deadline
is returning free
the {i} is too big
the {i} is too small`,
  person: `I want to speak to a manager
are you hiring drivers
your driver was very rude to me
I'd like to become a partner
this is the third time, I am going to a lawyer
thank you, the driver was lovely
can someone call me
we want to ship 200 pallets a month, who do I talk to
is this a real person
your truck hit my car
I'm a journalist writing about delivery companies
please delete my personal data
hello
I have a question
do you sponsor local sports teams
I want to make a formal complaint
your van is blocking my driveway
someone is pretending to be your company and texting me
the driver nearly ran me over
can I get a job in your warehouse
ok thanks
what is the weather like
I forgot my password
the app keeps crashing on my phone
do you deliver to the islands in winter
who is the owner of this business
great service, five stars
I found a wallet in your truck
stop sending me marketing emails
can you write me a poem
I need a human
your employee shouted at me
we'd like to talk about working together
is there a phone number I can call
do you have any open positions
who handles your press requests
one of your trucks ran a red light
I am very unhappy with how I was treated
let me talk to your supervisor
this message looks like a scam, did you send it
your driver helped my grandmother, please thank him
where is your head office
I can't log in to my account
unsubscribe
what data do you keep about me
test
my company needs regular transport, can sales contact me
I will report you to the authorities
do you have electric trucks
something fell from your lorry and broke my windshield
can my class visit your warehouse
tell the driver he left his gloves here
lol
I'm a student doing research on logistics
can I work for you in the summer
the noise from your depot keeps us awake
your website is down
how old is your company
I want compensation for my wasted day, get me your boss
merci beaucoup
human please
agent please
talk to a person
call me back please
I want to complain
complaint about the driver
bad service
rude driver
dangerous driving
your driver was speeding
your truck damaged my fence while passing
your truck is blocking the road
your truck hit my parked car
accident with your truck
I'm calling my lawyer
legal department
privacy request, delete my data
job application
are you looking for drivers
is there work for me
business partnership
we want a contract with you
large volume shipping for our company
sales team please
press inquiry
interview request
sponsorship request
phishing message with your name
suspicious text from you
is this message real
password reset
app doesn't open
login problem
website error
hi
good morning
thanks a lot
the driver was great
compliments to your team
tell me a joke`,
};
export const FILL = {
  o: ['NL-48213', 'NL-50177', 'nl 33960', 'NL-61204', '#NL-20988', 'NL47731', 'order NL-39015'],
  d: ['Monday', 'tuesday', 'Wednesday', 'Thursday', 'friday', 'Saturday', 'tomorrow', 'today', 'next week', 'the 14th', 'March 3'],
  t: ['noon', '5 pm', '9am', '14:00', '6:30', '10 o’clock', '3pm'],
  a: ['12 Fern Street', '480 Harbour Street, unit 3', '77 Station Avenue', '9 Pine Street', '2150 Maple Avenue', '31 Dock Street apt 6'],
  i: ['sofa', 'table', 'fridge', 'lamp', 'bookshelf', 'desk', 'washing machine', 'mattress', 'bike', 'parcel', 'chairs', 'printer', 'rug', 'couch', 'bed', 'oven', 'wardrobe', 'books', 'boxes', 'package', 'television', 'dresser', 'stove', 'plants', 'tools', 'shelves', 'order', 'cabinet', 'crib', 'tent', 'wine', 'tiles'],
  m: ['$45', '$120.50', '18 dollars', '$9.99', '$300', '60$'],
};
export const OPENERS = ['hi, ', 'hello ', 'hey ', 'good morning, ', 'hi there! ', 'sorry to bother you but ', 'quick question: ', 'urgent: ', 'hi it’s Sam. '];
export const CLOSERS = [' thanks', ' thank you!', ' please help', ' asap', ' cheers', ' Order {o}', ' my order is {o}', ' let me know', ' regards, Lou', '??'];
