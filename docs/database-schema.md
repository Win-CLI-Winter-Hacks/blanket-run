# Member 2 DynamoDB schema

| Table suffix | String partition key | Main attributes |
| --- | --- | --- |
| donations | donationId | Centre details, location, itemType, totalQuantity, availableQuantity, reservedQuantity, deliveredQuantity, createdAt |
| shelters | shelterId | Name, location, priority, requiredBlankets, requiredJackets, fulfilledBlankets, fulfilledJackets, reservedBlankets, reservedJackets |
| volunteers | volunteerId | Name, contact, availability |
| deliveries | deliveryId | donationId, shelterId, volunteerId, itemType, quantity, status, createdAt, updatedAt |

Tables use on-demand capacity and no secondary indexes. List endpoints scan all DynamoDB pages for the hackathon dataset.

The claim transaction checks stock, shelter demand, volunteer existence and delivery ID uniqueness. It shifts stock from available to reserved and holds matching demand at the shelter. Cancellation releases both reservations. Completion moves stock from reserved to delivered and shelter demand from reserved to fulfilled. Status changes and quantity changes commit together.

For API-created donations, total quantity equals available plus reserved plus delivered. For each item type at a shelter, reserved plus fulfilled stays at or below requested.
