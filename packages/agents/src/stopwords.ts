// Palabras vacías en español e inglés que no dicen nada sobre las habilidades de alguien.
export const STOPWORDS: ReadonlySet<string> = new Set(
  (
    'a al algo ante con contra cual cuando de del desde donde durante el ella ellos en entre era eran es esta estas este estos fue ' +
    'ha han hasta hay la las le les lo los mas me mi muy no nos nuestro o otra otro para pero por porque que quien se sin sobre su ' +
    'sus también tambien tiene tienen todo todos tu un una uno unos y ya como cada años anos equipo experiencia trabajo ' +
    'the and for with from that this have has had are was were will our your you who they their them its into over under about ' +
    'than then also been being not but all any can may per via using used use work team years experience'
  ).split(' ')
)
