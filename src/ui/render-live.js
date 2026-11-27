const icons = require('./icons');
const pages = require('./pages');
const data = require('./data');

module.exports = function renderLive(req, res, page, details = {}) {
  const user = req.session.user;
  const heading = pages[user.role][page] || ['My account', 'YOUR DASHLY ACCOUNT', 'Manage your account details.'];
  const notice = req.session.notice || '';
  delete req.session.notice;
  const navigation = data.nav[user.role].map(([group, links]) => [group, [...links]]);
  if (user.role === 'admin' && details.adminIsSuper === false) {
    for (const group of navigation) group[1] = group[1].filter(([key]) => !['admins','revenue','riders','market'].includes(key));
  }
  navigation.push(['Account', [['password', 'Change password', 'shield']]]);
  return res.render('workspace', {
    title: heading[0], eyebrow: heading[1], subtitle: heading[2],
    role: user.role, page, kind: 'live', live: true, livePortal: true,
    base: `/${user.role}`, icons, navigation, data: { people: {} },
    person: { name: user.name, initials: user.name.slice(0, 2).toUpperCase(), role: user.role, caption: 'A little local goes a long way.' },
    notice, sections: [], forms: [], filters: [], selections: {},
    csrf: req.session.csrf, ...details
  });
};
