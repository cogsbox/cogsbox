import { z } from "zod";

import { schema, s, createSchemaBox, OmitRelations } from "../src/schema.js";

import { v4 as uuidv4 } from "uuid";

const users = schema({
  _tableName: "users",
  id: s
    .sqlite({ type: "int", pk: true })
    .client({ value: ({ uuid }) => uuid() }),
  petId: s.reference(() => pets.id),
  pets: s.hasMany([]),
});
const pets = schema({
  _tableName: "pets",
  id: s.sqlite({ type: "int", pk: true }),
  userId: s.reference(() => users.id),
  owner: s.hasOne(true),
});
const posts = schema({
  _tableName: "posts",
  id: s.sqlite({ type: "int", pk: true }),
  userId: s.reference(() => users.id),

  aboutPet: s.hasOne(true),
});

const schemas = { users, pets, posts };

const box2 = createSchemaBox(schemas, {
  users: {
    pets: { fromKey: "id", toKey: pets.userId },
  },
  pets: { owner: { toKey: users.id, fromKey: "userId" } },
  posts: {
    aboutPet: {
      fromKey: "id",
      toKey: pets.userId,
    },
  },
});

const usersEndSchema = box2.users;
const petsEndSchema = box2.pets;
const test = petsEndSchema.defaults;
const test2 = petsEndSchema.schemas.clientChecked;

const testShape: typeof petsEndSchema.RelationSelection = {
  owner: { pets: true }, //is now broken
};

petsEndSchema.nav.owner.pets.owner.pets.owner;

const testPets = petsEndSchema.schemas;

const clientSChema = usersEndSchema.createView({ pets: true });

const defaults = clientSChema.defaults;
type ClientUser = z.infer<typeof clientSChema.schemas.clientChecked>;
/*type ClientUser = {
    id: string | number;
    petId: number;
    pets: {
        id: number;
        userId: string | number;
    }[];
}*/

const clientSChema2 = usersEndSchema.schemas.clientChecked;
type ClientUser3 = z.infer<typeof clientSChema2>;

const clientSChemView = usersEndSchema.createView({
  pets: { owner: { pets: true } },
}).schemas.clientChecked;

type ClientUserview = z.infer<typeof clientSChemView>;
// Test the pets relation in working example
