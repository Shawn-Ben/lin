import './ProfileSheet.css'

const CODE = 'https://github.com/Shawn-Ben/lin'
const Out = ({ to, children }: { to: string; children: string }) => (
  <a href={to} target="_blank" rel="noreferrer">
    {children}
  </a>
)

// Also shown before signing up. When Lin starts saving or sending something new, it has to be added here.
export function Privacy() {
  return (
    <div className="profile credits privacy">
      <p>Lin has no ads and doesn’t track you or sell anything. This is what it keeps, and who gets to see it.</p>
      <section>
        <h3>What’s saved</h3>
        <p>Your email, name and photo, what you log, your answers to the questions (such as age, height, weight and health), your dishes, saved workouts, what you have at home, your goals, settings, themes and reminders, who your friends are, and the cheers of the last three days.</p>
        <p>It’s in your account and on the devices you use, so Lin also works without internet. Your password is only kept scrambled, so nobody can read it.</p>
        <p>A picture you put behind the pages stays on that device. It isn’t sent anywhere.</p>
      </section>
      <section>
        <h3>Who can see it</h3>
        <ul>
          <li>Friends see your name, photo and streak. They can send you a cheer once a day. They never see your food, weight or workouts.</li>
          <li>Someone you ask to be friends sees your name and photo.</li>
          <li>Foods and dishes you add to the Food Bank are for everyone, without your name on them. Lin does remember who changed what, so mistakes can be undone.</li>
          <li>The person who runs Lin takes care of the database, so they could open it. It’s only for fixing problems.</li>
        </ul>
      </section>
      <section>
        <h3>Who helps run Lin</h3>
        <ul>
          <li>
            <b>Supabase</b> keeps the accounts and logs, and <b>Vercel</b> delivers the app. Like any website, they see your internet address.
          </li>
          <li>
            <b>Google</b> reads your food photos, checks foods you type in the first questions, and answers when you use LinAI or ask for recipe ideas. It gets what you type or tick there, and today’s numbers only if you turn that on. It doesn’t get your name. Google may use all of this to improve its products and people there may look at it, so keep faces and private things out. Lin doesn’t keep the photos or the chat. This part is only for people 18 and older. <Out to="https://ai.google.dev/gemini-api/terms">Google’s terms</Out>
          </li>
          <li>
            <b>Open Food Facts</b> gets the number of a barcode you scan. When you search online, it gets your words, and so does <b>USDA FoodData Central</b>, the US government’s food database. Neither is told who is asking.
          </li>
          <li>
            <b>Apple, Google, Mozilla or Microsoft</b> bring notifications to your phone. The text is locked, so they can’t read it.
          </li>
          <li>
            <b>Bukas</b> gets your workout days, weigh-in day and goals, only if you connect it.
          </li>
        </ul>
      </section>
      <section>
        <h3>Taking it with you, or deleting it</h3>
        <p>In your profile, under Settings and then Your data, you can download everything or delete your account. Deleting is right away and can’t be undone. Foods you added to the Food Bank stay, without a link to you.</p>
      </section>
      <p>
        Questions? Ask on <Out to={`${CODE}/issues`}>GitHub</Out>. Anyone can read what you write there, so leave out private things.
      </p>
      <p className="note">Last changed on January 2, 2027</p>
    </div>
  )
}
