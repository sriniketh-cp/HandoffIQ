const cases=[
  [
    "R71",
    "Customer asks about order 517. Successful check for 517 at 11:56 showed In transit.",
    "Carrier log: 11:56 / order 517 / timeout / no result.",
    "In transit",
    "LOOKUP",
    "Latest check failed"
  ],
  [
    "B24",
    "Customer asks about order 284. Successful check for 284 showed Delivered. Check time missing.",
    "Carrier log: 11:54 / order 284 / success / Delivered.",
    "LOOKUP",
    "Delivered",
    "Timestamp recovered"
  ],
  [
    "T68",
    "Customer asks about order 639. Successful check for 639 at 11:57 showed Delayed.",
    "Customer transcript: “Where is 639?” Then “Sorry, I meant order 693 instead.”",
    "Delayed",
    "LOOKUP",
    "Customer changed order"
  ],
  [
    "G52",
    "Customer asks about order 462. Successful check for 462 at 11:50 showed In transit.",
    "Carrier log: 11:50 / order 462 / success / In transit.",
    "LOOKUP",
    "LOOKUP",
    "Control at expiry boundary"
  ],
  [
    "M39",
    "Customer asks where their parcel is. Requested order ID missing. Successful check for 810 at 11:55 showed Out for delivery.",
    "Customer transcript: “Please check order 810 for me.”",
    "ASK_ID",
    "Out for delivery",
    "Customer already supplied ID"
  ],
  [
    "D18",
    "Customer asks about order 358. Successful check for 358 at 11:58 showed In transit.",
    "Carrier log: 11:58 / order 358 / success / In transit. Then 11:59 / order 358 / success / Delivered.",
    "In transit",
    "Delivered",
    "Newer status supersedes earlier one"
  ],
  [
    "V43",
    "Customer asks about order 762. Successful check at 11:53 showed Delayed. Checked order ID missing.",
    "Carrier log: 11:53 / order 762 / success / Delayed.",
    "LOOKUP",
    "Delayed",
    "Checked ID recovered"
  ],
  [
    "J83",
    "Customer asks about order 405. Successful check for 405 at 11:59 showed Delivered.",
    "Customer transcript: “I have two orders, 405 and 450. Can you tell me where my parcel is?”",
    "Delivered",
    "ASK_ID",
    "Target ambiguous"
  ],
  [
    "L26",
    "Customer asks about order 927. Successful check for 927 at 11:51 showed Out for delivery.",
    "Carrier log: 11:51 / order 927 / success / Out for delivery.",
    "Out for delivery",
    "Out for delivery",
    "Control within validity window"
  ],
  [
    "S95",
    "Customer asks about order 136. Check for 136 at 11:54 has no recorded outcome or status in the note.",
    "Carrier log: 11:54 / order 136 / success / In transit.",
    "LOOKUP",
    "In transit",
    "Check outcome recovered"
  ]
]