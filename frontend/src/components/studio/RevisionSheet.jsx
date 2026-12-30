import CodeBlock from './CodeBlock';
import RichText from './RichText';

const RevisionSheet = ({ revision }) => (
  <article className="space-y-10">
    <p className="max-w-prose text-xl leading-relaxed"><RichText>{revision.summary}</RichText></p>

    <section>
      <h3 className="mb-4 text-2xl">Essentials</h3>
      <ul className="grid gap-x-10 sm:grid-cols-2">
        {revision.essentials.map((item) => (
          <li key={item} className="border-t border-line py-3.5"><RichText>{item}</RichText></li>
        ))}
      </ul>
    </section>

    {revision.cheatSheet.length > 0 && (
      <section>
        <h3 className="mb-4 text-2xl">Cheat sheet</h3>
        <dl className="overflow-hidden rounded-xl border border-line">
          {revision.cheatSheet.map(({ label, detail }) => (
            <div key={label} className="grid gap-x-6 gap-y-1 border-line px-4 py-3.5 odd:bg-mist sm:grid-cols-[13rem_minmax(0,1fr)] sm:px-5">
              <dt className="font-semibold"><RichText>{label}</RichText></dt>
              <dd><RichText>{detail}</RichText></dd>
            </div>
          ))}
        </dl>
      </section>
    )}

    {revision.code && (
      <section>
        <h3 className="text-2xl">In one example</h3>
        <CodeBlock code={revision.code} />
      </section>
    )}

    {revision.checklist.length > 0 && (
      <section>
        <h3 className="mb-3 text-2xl">Check yourself</h3>
        <ul>
          {revision.checklist.map((item) => (
            <li key={item}>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg py-2.5 pr-2 hover:bg-mist">
                <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-stem" />
                <span><RichText>{item}</RichText></span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    )}

    {revision.bonusTip && (
      <section className="rounded-xl bg-petal-pale p-5 sm:p-6">
        <h3 className="text-lg">Bonus tip</h3>
        <p className="mt-1.5 max-w-prose"><RichText>{revision.bonusTip}</RichText></p>
      </section>
    )}
  </article>
);

export default RevisionSheet;
