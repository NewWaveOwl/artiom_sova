import Drawer from './Drawer';
import flower from '../../assets/art/flower_deconstruction.jpg?url';
const images = import.meta.glob('../../assets/{projects,art,game}/*.png', {
  query: '?url',
  import: 'default',
  eager: true,
});
export default function ProjectDrawer({ vault, close }) {
  const { category, name, stack, description, links, color, accent, number } =
    vault;
  return (
    <Drawer title={name} close={close}>
      <article style={{ '--color': color, '--accent': accent }}>
        <header>
          <small>PORTFOLIO　 /　 0{number}</small>
          <div className={'artwork art' + number}>
            {vault.images.map((key) => (
              <img
                key={key}
                src={images['../../assets/' + key + '.png']}
                alt=""
              />
            ))}
            {!vault.images.length && <strong>{name}</strong>}
          </div>
          {category}
        </header>
        <section>
          <h1>{name}</h1>
          <strong>{stack}</strong>
          <hr />
          <p>{description}</p>
          {number === 8 && (
            <img width="100%" src={flower} alt="Flower deconstruction" />
          )}
          {Object.entries(links).map(([label, url]) => (
            <a key={label} href={url} target="_blank" rel="noreferrer">
              {label} →
            </a>
          ))}
        </section>
      </article>
    </Drawer>
  );
}
