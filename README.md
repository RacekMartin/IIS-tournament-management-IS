# IIS project documentation

## Data model

<img width="1079" height="1346" alt="ERD-15 10 26 drawio(1)" src="https://github.com/user-attachments/assets/e85c3e95-554e-4f5d-8444-0b1f4bfa1313" />


## Use Case Diagram

<img width="1079" height="1346" alt="UCS-15 10 26 drawio" src="https://github.com/user-attachments/assets/f5f9af2a-5d12-4858-bc04-ecabb7e45b9c" />

## Tournament cancellation

### User perspective

#### Tournament creator
The tournament creator can cancel the tournament at any time. The only exception is that they cannot cancel a tournament after it has already finished.

#### Participants

After cancelling the tournament, all participants will receive an inbox message informing them that the tournament was cancelled. If the tournament was a team tournament, all members of the team will receive this message.

### Database

After the tournament is cancelled and the messages have been sent to its participants, there are two options for handling this change in the database:

NOTE: From the database's perspective, a match took place only if its result is set.

1. When no matches took place in the tournament, the tournament record will be deleted from the database. In this case, there is no need to keep the tournament in the database, as it will not affect the match history of our users.

2. When at least one match took place, the tournament record will be kept in the database and the **state** attribute will be set to **CANCELLED**. All completed matches must remain in the users' match history, so the tournament cannot be deleted.
