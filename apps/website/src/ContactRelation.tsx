import { useState } from "react";
import { Icon } from "./Icons";
import { formatResult } from "./formatResult";
import { SqlCode } from "./SqlCode";
import { WalkthroughCode } from "./WalkthroughCode";
import schema from "./example/relations/contacts.ts?raw";
import query from "./example/relations/query.ts?raw";
import { contacts, teams, sql } from "./example/relations/contacts.json";

export function ContactRelation({ step }: { step: "relations" | "query" }) {
  const [selected, select] = useState(0);
  const { row, client } = teams[selected]!;
  const defining = step === "relations";
  return (
    <div className="cb-diagram cb-contact-relation" data-lib="shape">
      {defining ? (
        <section className="cb-code cb-definition" aria-label="Contact and team">
          <h3>
            <Icon name="shape" size={20} />
            Relation <small>contacts.ts</small>
          </h3>
          <WalkthroughCode file="contacts.ts" source={schema} match={/reference|hasMany|fromKey/} />
        </section>
      ) : (
        <section className="cb-code cb-definition" aria-label="Team query">
          <h3>
            <Icon name="code" size={18} />
            Query <small>query.ts</small>
          </h3>
          <WalkthroughCode file="query.ts" source={query} match={/createView|findById/} />
        </section>
      )}
      <div className="cb-outputs">
        <section>
          <h3>
            <Icon name="database" size={17} />
            SQLite · teams
          </h3>
          <table aria-label="Choose a team">
            <thead>
              <tr>
                <th>id</th>
                <th>name</th>
              </tr>
            </thead>
            <tbody>
              {teams.map(({ row: team }, index) => (
                <tr key={team.id} data-focus={selected === index}>
                  <td>{team.id}</td>
                  <td>
                    <button aria-pressed={selected === index} onClick={() => select(index)}>
                      {team.name}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h3>
            <Icon name="database" size={17} />
            SQLite · contacts
          </h3>
          <table aria-label="Contact rows">
            <thead>
              <tr>
                <th>teamId</th>
                <th>name</th>
                <th>active</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.name} data-focus={contact.teamId === row.id}>
                  <td>{contact.teamId}</td>
                  <td>{contact.name}</td>
                  <td>{contact.active}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        {defining ? (
          <section>
            <h3>
              <Icon name="database" size={17} />
              Generated SQL
            </h3>
            <SqlCode file="SQLite" source={sql} />
          </section>
        ) : (
          <section aria-live="polite">
            <h3>
              <Icon name="client" size={17} />
              Client result <small>query(db, {row.id})</small>
            </h3>
            <WalkthroughCode
              file="Team with contacts"
              source={formatResult(client)}
              match={/"active"|"contacts"/}
            />
          </section>
        )}
      </div>
    </div>
  );
}
