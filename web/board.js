'use strict';
// Generated from the SimC Lab page template (markup and logic). Edit the template and regenerate, not this file.
window.BOARD_MARKUP = "<div style=\"min-height: 100vh; box-sizing: border-box; background: #101826; color: #C9D4E5; font-family: 'Barlow', 'Segoe UI', sans-serif; font-size: 15px; line-height: 1.4; display: flex; flex-direction: column\">\n<header style=\"display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 32px; background: #172133; border-bottom: 1px solid #223049\">\n<div style=\"display: flex; align-items: center; gap: 12px\">\n<span style=\"font-size: 22px; font-weight: 600; color: #E6EDF8\"><span style=\"color: #3FC9F2\">SimC</span> Lab</span>\n<span style=\"font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #F2C14E; border: 1px solid #6B5A2A; padding: 2px 8px\">EXPERIMENTAL</span>\n</div>\n<nav style=\"display: flex; gap: 20px; font-size: 14px\"><a href=\"{{sourceHref}}\" target=\"_blank\" rel=\"noopener\">Source (GPL-3)</a><a href=\"{{discordHref}}\" target=\"_blank\" rel=\"noopener\">Discord</a></nav>\n</header>\n<main style=\"width: 100%; max-width: 1240px; box-sizing: border-box; margin: 0 auto; padding: 20px 24px 36px; display: flex; flex-direction: column; gap: 16px\">\n<div style=\"display: flex; gap: 12px; align-items: flex-start; padding: 10px 16px; background: #1F2430; border: 1px solid #6B5A2A; color: #E8DDBF\">\n<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#F2C14E\" stroke-width=\"2\" aria-hidden=\"true\" style=\"flex: none; margin-top: 2px\"><path d=\"M12 3l10 18H2z\"></path><path d=\"M12 10v5\"></path><path d=\"M12 18v.5\"></path></svg>\n<div>Experimental changes, not in SimulationCraft or Raidbots yet.</div>\n</div>\n<div style=\"display: flex; flex-wrap: wrap; align-items: flex-end; gap: 6px; border-bottom: 2px solid #3FC9F2\">\n<sc-for list=\"{{tabs}}\" as=\"t\" hint-placeholder-count=\"3\"><button style=\"{{t.style}}\" onClick=\"{{t.pick}}\" aria-pressed=\"{{t.on}}\">{{t.label}}</button></sc-for>\n<div style=\"flex: 1\"></div>\n<sc-if value=\"{{showBack}}\" hint-placeholder-val=\"{{ false }}\"><button style=\"margin-bottom: 6px; background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 5px 12px\" onClick=\"{{back}}\">{{backLabel}}</button></sc-if>\n</div>\n\n<sc-if value=\"{{showBuildCards}}\" hint-placeholder-val=\"{{ false }}\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<button style=\"{{buildsHead}}\" onClick=\"{{toggleBuilds}}\" aria-expanded=\"{{buildsExpanded}}\"><span style=\"width: 24px; flex: none; font-size: 22px; line-height: 1; color: #3FC9F2\">{{buildsChevron}}</span><span style=\"font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #A9B8CD\">{{buildCardsTitle}}</span><span style=\"flex: 1\"></span><span style=\"font-size: 13px; color: #C9D4E5\">{{buildsPick}}</span></button>\n<sc-if value=\"{{buildsOpen}}\" hint-placeholder-val=\"{{ true }}\">\n<div style=\"padding: 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px\">\n<sc-for list=\"{{buildCards}}\" as=\"c\" hint-placeholder-count=\"7\">\n<div style=\"{{c.card}}\">\n<button style=\"display: flex; justify-content: space-between; align-items: baseline; gap: 8px; background: none; border: none; padding: 0; color: inherit; text-align: left\" onClick=\"{{c.pick}}\" aria-pressed=\"{{c.on}}\"><span style=\"font-size: 16px; font-weight: 600; color: #E6EDF8\">{{c.label}}</span><span style=\"{{c.groupStyle}}\">{{c.group}}</span></button>\n<span style=\"display: flex; flex-wrap: wrap; gap: 6px\"><sc-for list=\"{{c.tags}}\" as=\"g\" hint-placeholder-count=\"2\"><span style=\"font-size: 12px; padding: 1px 8px; border: 1px solid #2D3D5C; color: #A9B8CD\">{{g.label}}</span></sc-for></span>\n<span style=\"color: #A9B8CD; font-size: 13px\">{{c.change}}</span>\n<span style=\"display: flex; flex-wrap: wrap; gap: 6px\"><sc-for list=\"{{c.versions}}\" as=\"v\" hint-placeholder-count=\"3\"><button style=\"{{v.style}}\" onClick=\"{{v.pick}}\" aria-pressed=\"{{v.on}}\"><span>{{v.label}}</span><span style=\"{{v.dpsStyle}}\">{{v.dps}} {{v.best}}</span></button></sc-for></span>\n<sc-if value=\"{{c.showDre}}\" hint-placeholder-val=\"{{ false }}\">\n<span style=\"display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; padding-top: 8px; border-top: 1px solid #2D3D5C\">\n<button style=\"display: flex; align-items: center; gap: 8px; background: none; border: none; padding: 2px 0; color: #E6EDF8; text-align: left\" onClick=\"{{c.dre.toggle}}\" disabled=\"{{c.dre.disabled}}\" aria-pressed=\"{{c.dre.on}}\"><span style=\"{{c.dre.pill}}\"><span style=\"{{c.dre.knob}}\"></span></span><span style=\"font-size: 14px; font-weight: 600\">{{c.dre.title}}</span></button>\n<span style=\"display: flex; gap: 4px\"><sc-for list=\"{{c.dre.durs}}\" as=\"g\" hint-placeholder-count=\"3\"><button style=\"{{g.style}}\" onClick=\"{{g.pick}}\" disabled=\"{{g.disabled}}\" aria-pressed=\"{{g.on}}\">{{g.label}}</button></sc-for></span>\n<span style=\"{{c.dre.stateStyle}}\">{{c.dre.state}}</span>\n</span>\n</sc-if>\n</div>\n</sc-for>\n</div>\n</sc-if>\n</section>\n</sc-if>\n\n<sc-if value=\"{{showChar}}\" hint-placeholder-val=\"{{ true }}\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 7px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #A9B8CD\">CHARACTER</div>\n<div style=\"padding: 14px; display: flex; flex-wrap: wrap; gap: 16px\">\n<div style=\"flex: 1 1 380px; min-width: 0; display: flex; flex-direction: column; gap: 8px\">\n<label for=\"imp\" style=\"color: #A9B8CD; font-size: 14px\">Paste the SimC addon string (/simc in game)</label>\n<textarea id=\"imp\" rows=\"5\" style=\"box-sizing: border-box; width: 100%; resize: vertical; background: #0C1320; border: 1px solid #2D3D5C; color: #C9D4E5; font-family: Consolas, monospace; font-size: 12px; line-height: 1.45; padding: 8px\" value=\"{{importText}}\" readOnly=\"{{importReadOnly}}\" onChange=\"{{importEdit}}\" spellcheck=\"false\"></textarea>\n<sc-if value=\"{{showDefaults}}\" hint-placeholder-val=\"{{ true }}\">\n<div style=\"display: flex; flex-wrap: wrap; gap: 6px; align-items: center\"><span style=\"color: #7B8CA5; font-size: 14px\">Or a default:</span>\n<sc-for list=\"{{profSeg}}\" as=\"s\" hint-placeholder-count=\"2\"><button style=\"{{s.style}}\" onClick=\"{{s.pick}}\" aria-pressed=\"{{s.on}}\" title=\"{{s.title}}\">{{s.label}}</button></sc-for>\n</div>\n</sc-if>\n<sc-if value=\"{{showBuildSelect}}\" hint-placeholder-val=\"{{ false }}\">\n<div style=\"display: flex; flex-wrap: wrap; gap: 8px; align-items: center\">\n<label style=\"display: flex; align-items: center; gap: 8px; color: #A9B8CD; font-size: 14px\">Or a build <select style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #E6EDF8; padding: 5px 8px; min-width: 260px\" value=\"{{buildValue}}\" onChange=\"{{pickBuildSel}}\"><sc-for list=\"{{buildSelOptions}}\" as=\"o\" hint-placeholder-count=\"7\"><option value=\"{{o.id}}\">{{o.label}}</option></sc-for></select></label>\n</div>\n<div style=\"display: flex; flex-wrap: wrap; gap: 6px; align-items: center\"><span style=\"color: #7B8CA5; font-size: 14px\">Set:</span><sc-for list=\"{{versionSeg}}\" as=\"v\" hint-placeholder-count=\"3\"><button style=\"{{v.style}}\" onClick=\"{{v.pick}}\" aria-pressed=\"{{v.on}}\">{{v.label}}</button></sc-for></div>\n<span style=\"color: #A9B8CD; font-size: 13px\">{{buildSummary}}</span>\n</sc-if>\n</div>\n<div style=\"flex: 1 1 420px; min-width: 0; background: #172133; border: 1px solid #2D3D5C; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px\">\n<div style=\"display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; align-items: baseline\">\n<div><div style=\"font-size: 18px; font-weight: 600; color: #E6EDF8\">{{char.name}}</div><div style=\"color: #A9B8CD; font-size: 14px\">{{char.line}}</div></div>\n<div style=\"text-align: right\"><div style=\"font-size: 22px; font-weight: 700; color: #E6EDF8\">{{char.ilvl}}</div><div style=\"color: #7B8CA5; font-size: 12px; letter-spacing: 0.06em\">ITEM LEVEL</div></div>\n</div>\n<div style=\"display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 16px; font-size: 13px\">\n<sc-for list=\"{{char.gear}}\" as=\"g\" hint-placeholder-count=\"16\"><div style=\"display: flex; gap: 8px; min-width: 0\"><span style=\"width: 62px; flex: none; color: #7B8CA5\">{{g.slot}}</span><span style=\"flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap\">{{g.name}}</span><span style=\"color: #A9B8CD\">{{g.ilvl}}</span></div></sc-for>\n</div>\n</div>\n</div>\n</section>\n</sc-if>\n\n<sc-if value=\"{{showEditor}}\" hint-placeholder-val=\"{{ false }}\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 7px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #A9B8CD\">SIMC INPUT</div>\n<sc-if value=\"{{editorEditable}}\" hint-placeholder-val=\"{{ false }}\"><textarea value=\"{{editorText}}\" onChange=\"{{editorEdit}}\" spellcheck=\"false\" wrap=\"off\" style=\"display: block; box-sizing: border-box; width: 100%; height: 300px; margin: 0; border: none; resize: vertical; padding: 8px 10px; background: #0C1320; color: #C9D4E5; font-family: Consolas, monospace; font-size: 12px; line-height: 18px; white-space: pre\"></textarea></sc-if>\n<sc-if value=\"{{editorStatic}}\" hint-placeholder-val=\"{{ true }}\">\n<div style=\"display: flex; background: #0C1320; font-family: Consolas, monospace; font-size: 12px; line-height: 18px; max-height: 300px; overflow: auto\">\n<div style=\"flex: none; padding: 8px; text-align: right; color: #56657F; border-right: 1px solid #223049\"><sc-for list=\"{{editorLines}}\" as=\"l\" hint-placeholder-count=\"12\"><div>{{l.n}}</div></sc-for></div>\n<div style=\"flex: 1; min-width: 0; padding: 8px 10px; white-space: pre\"><sc-for list=\"{{editorLines}}\" as=\"l\" hint-placeholder-count=\"12\"><div>{{l.text}}</div></sc-for></div>\n</div>\n</sc-if>\n</section>\n</sc-if>\n\n<sc-if value=\"{{showActors}}\" hint-placeholder-val=\"{{ false }}\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 7px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #A9B8CD\">ACTORS</div>\n<sc-for list=\"{{actors}}\" as=\"a\" hint-placeholder-count=\"3\">\n<div style=\"display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 10px 14px; border-bottom: 1px solid #223049\">\n<span style=\"width: 28px; height: 28px; flex: none; display: flex; align-items: center; justify-content: center; background: #1A3253; border: 1px solid #3FC9F2; color: #E6EDF8; font-weight: 700\">{{a.letter}}</span>\n<input value=\"{{a.name}}\" onChange=\"{{a.rename}}\" aria-label=\"Actor name\" style=\"width: 230px; background: #0C1320; border: 1px solid #2D3D5C; color: #E6EDF8; font: inherit; font-size: 14px; padding: 5px 8px\">\n<sc-if value=\"{{a.showTalents}}\" hint-placeholder-val=\"{{ true }}\"><label style=\"display: flex; align-items: center; gap: 8px; color: #A9B8CD; font-size: 14px\">Talents <select style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #E6EDF8; padding: 5px 8px; min-width: 230px\" value=\"{{a.build}}\" onChange=\"{{a.pickBuild}}\"><sc-for list=\"{{buildOptions}}\" as=\"o\" hint-placeholder-count=\"2\"><option value=\"{{o.id}}\">{{o.label}}</option></sc-for></select></label></sc-if>\n<sc-if value=\"{{a.buildSel}}\" hint-placeholder-val=\"{{ false }}\"><label style=\"display: flex; align-items: center; gap: 8px; color: #A9B8CD; font-size: 14px\">Build <select style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #E6EDF8; padding: 5px 8px; min-width: 240px\" value=\"{{a.buildValue}}\" onChange=\"{{a.pickB}}\"><sc-for list=\"{{buildSelOptions}}\" as=\"o\" hint-placeholder-count=\"7\"><option value=\"{{o.id}}\">{{o.label}}</option></sc-for></select></label><label style=\"display: flex; align-items: center; gap: 8px; color: #A9B8CD; font-size: 14px\">Set <select style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #E6EDF8; padding: 5px 8px; min-width: 150px\" value=\"{{a.verValue}}\" onChange=\"{{a.pickVer}}\"><sc-for list=\"{{verOptions}}\" as=\"o\" hint-placeholder-count=\"3\"><option value=\"{{o.id}}\">{{o.label}}</option></sc-for></select></label></sc-if>\n<sc-if value=\"{{a.showBuildText}}\" hint-placeholder-val=\"{{ false }}\"><span style=\"flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #A9B8CD; font-size: 14px\" title=\"{{a.buildText}}\">{{a.buildText}}</span></sc-if>\n<sc-if value=\"{{a.tierPick}}\" hint-placeholder-val=\"{{ false }}\"><label style=\"display: flex; align-items: center; gap: 8px; color: #A9B8CD; font-size: 14px\">Tier <select style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #E6EDF8; padding: 5px 8px; min-width: 150px\" value=\"{{a.tierValue}}\" onChange=\"{{a.pickTier}}\"><sc-for list=\"{{tierOptions}}\" as=\"t\" hint-placeholder-count=\"3\"><option value=\"{{t.id}}\">{{t.label}}</option></sc-for></select></label></sc-if>\n<span style=\"flex: 1\"></span>\n<sc-for list=\"{{a.switches}}\" as=\"w\" hint-placeholder-count=\"2\"><button style=\"{{w.style}}\" onClick=\"{{w.toggle}}\" disabled=\"{{w.disabled}}\" aria-pressed=\"{{w.on}}\"><span style=\"{{w.pill}}\"><span style=\"{{w.knob}}\"></span></span>{{w.label}}</button></sc-for>\n<sc-if value=\"{{a.showPcs}}\" hint-placeholder-val=\"{{ false }}\"><span style=\"display: flex; gap: 4px\"><sc-for list=\"{{a.pcs}}\" as=\"p\" hint-placeholder-count=\"2\"><button style=\"{{p.style}}\" onClick=\"{{p.pick}}\" disabled=\"{{p.disabled}}\" aria-pressed=\"{{p.on}}\">{{p.label}}</button></sc-for></span></sc-if>\n<sc-if value=\"{{a.showDreDur}}\" hint-placeholder-val=\"{{ false }}\"><span style=\"display: flex; gap: 4px\"><sc-for list=\"{{a.dreDurs}}\" as=\"p\" hint-placeholder-count=\"3\"><button style=\"{{p.style}}\" onClick=\"{{p.pick}}\" disabled=\"{{p.disabled}}\" aria-pressed=\"{{p.on}}\">{{p.label}}</button></sc-for></span></sc-if>\n<button style=\"background: none; border: 1px solid #2D3D5C; color: #7B8CA5; padding: 3px 8px\" onClick=\"{{a.remove}}\" disabled=\"{{a.locked}}\" aria-label=\"Remove actor\">x</button>\n</div>\n</sc-for>\n<div style=\"display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 14px\">\n<button style=\"background: #1A2539; border: 1px solid #3E7A44; color: #6FCB7F; padding: 6px 12px\" onClick=\"{{addActor}}\">+ Add actor</button>\n<sc-if value=\"{{showPairs}}\" hint-placeholder-val=\"{{ false }}\"><span style=\"color: #7B8CA5; font-size: 14px; margin-left: 8px\">{{pairLabel}}</span><sc-for list=\"{{pairChips}}\" as=\"p\" hint-placeholder-count=\"6\"><button style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 5px 10px; font-size: 13px\" onClick=\"{{p.pick}}\">{{p.label}}</button></sc-for></sc-if>\n</div>\n</section>\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 7px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #A9B8CD\">TALENT BUILDS</div>\n<sc-for list=\"{{buildRows}}\" as=\"b\" hint-placeholder-count=\"2\">\n<div style=\"display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 9px 14px; border-bottom: 1px solid #223049\">\n<input value=\"{{b.label}}\" onChange=\"{{b.rename}}\" aria-label=\"Build name\" style=\"width: 260px; font-weight: 600; background: #0C1320; border: 1px solid #2D3D5C; color: #E6EDF8; font: inherit; font-size: 14px; padding: 5px 8px\">\n<span style=\"flex: 1 1 240px; min-width: 0; font-family: Consolas, monospace; font-size: 12px; color: #7B8CA5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap\">{{b.string}}</span>\n<button style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 4px 10px\" onClick=\"{{b.copy}}\">Copy into a new build</button>\n</div>\n</sc-for>\n<div style=\"display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 14px\">\n<button style=\"background: #1A2539; border: 1px solid #3E7A44; color: #6FCB7F; padding: 6px 12px\" onClick=\"{{newBuild}}\">+ New talent build</button>\n</div>\n</section>\n</sc-if>\n\n<sc-if value=\"{{showSetup}}\" hint-placeholder-val=\"{{ true }}\">\n<div style=\"display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start\">\n<sc-if value=\"{{showToggles}}\" hint-placeholder-val=\"{{ true }}\">\n<section style=\"flex: 1 1 520px; min-width: 0; background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 7px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #A9B8CD\">EXPERIMENTAL CHANGES</div>\n<sc-if value=\"{{cardsLook}}\" hint-placeholder-val=\"{{ true }}\">\n<div style=\"padding: 14px; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px\">\n<sc-for list=\"{{switches}}\" as=\"w\" hint-placeholder-count=\"2\">\n<button style=\"{{w.card}}\" onClick=\"{{w.toggle}}\" disabled=\"{{w.disabled}}\" aria-pressed=\"{{w.on}}\">\n<span style=\"display: flex; justify-content: space-between; align-items: center; gap: 10px\"><span style=\"font-size: 16px; font-weight: 600; color: #E6EDF8\">{{w.title}}</span><span style=\"{{w.pill}}\"><span style=\"{{w.knob}}\"></span></span></span>\n<span style=\"color: #A9B8CD; font-size: 14px; text-align: left\">{{w.desc}}</span>\n<span style=\"{{w.stateStyle}}\">{{w.state}}</span>\n</button>\n</sc-for>\n<sc-if value=\"{{showTierCard}}\" hint-placeholder-val=\"{{ false }}\">\n<div style=\"{{tierCard.card}}\">\n<button style=\"display: flex; justify-content: space-between; align-items: center; gap: 10px; background: none; border: none; padding: 0; color: inherit; text-align: left\" onClick=\"{{tierCard.toggle}}\" disabled=\"{{tierCard.disabled}}\" aria-pressed=\"{{tierCard.on}}\"><span style=\"font-size: 16px; font-weight: 600; color: #E6EDF8\">{{tierCard.title}}</span><span style=\"{{tierCard.pill}}\"><span style=\"{{tierCard.knob}}\"></span></span></button>\n<span style=\"color: #A9B8CD; font-size: 14px; text-align: left\">{{tierCard.desc}}</span>\n<span style=\"display: flex; gap: 6px\"><sc-for list=\"{{tierCard.pcs}}\" as=\"g\" hint-placeholder-count=\"2\"><button style=\"{{g.style}}\" onClick=\"{{g.pick}}\" disabled=\"{{g.disabled}}\" aria-pressed=\"{{g.on}}\">{{g.label}}</button></sc-for></span>\n<span style=\"{{tierCard.stateStyle}}\">{{tierCard.state}}</span>\n</div>\n</sc-if>\n<sc-if value=\"{{showDreSwitch}}\" hint-placeholder-val=\"{{ false }}\">\n<div style=\"{{dreCtl.card}}\">\n<button style=\"display: flex; justify-content: space-between; align-items: center; gap: 10px; background: none; border: none; padding: 0; color: inherit; text-align: left\" onClick=\"{{dreCtl.toggle}}\" disabled=\"{{dreCtl.disabled}}\" aria-pressed=\"{{dreCtl.on}}\"><span style=\"display: flex; align-items: center; gap: 8px\"><span style=\"font-size: 16px; font-weight: 600; color: #E6EDF8\">{{dreCtl.title}}</span><span style=\"{{dreCtl.badge}}\">WHAT-IF</span></span><span style=\"{{dreCtl.pill}}\"><span style=\"{{dreCtl.knob}}\"></span></span></button>\n<span style=\"color: #A9B8CD; font-size: 14px; text-align: left\">{{dreCtl.desc}}</span>\n<span style=\"display: flex; flex-wrap: wrap; align-items: center; gap: 6px\"><span style=\"color: #7B8CA5; font-size: 13px; margin-right: 2px; white-space: nowrap\">{{dreCtl.durLabel}}</span><sc-for list=\"{{dreCtl.durs}}\" as=\"g\" hint-placeholder-count=\"3\"><button style=\"{{g.style}}\" onClick=\"{{g.pick}}\" disabled=\"{{g.disabled}}\" aria-pressed=\"{{g.on}}\">{{g.label}}</button></sc-for></span>\n<span style=\"{{dreCtl.stateStyle}}\">{{dreCtl.state}}</span>\n</div>\n</sc-if>\n</div>\n<sc-if value=\"{{tierChoice}}\" hint-placeholder-val=\"{{ false }}\">\n<div style=\"margin: 0 14px 14px; padding: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; background: #172133; border: 1px solid #2D3D5C\">\n<span style=\"font-size: 16px; font-weight: 600; color: #E6EDF8\">12.2 tier set</span>\n<span style=\"display: flex; flex-wrap: wrap; gap: 6px\"><sc-for list=\"{{tierSeg}}\" as=\"g\" hint-placeholder-count=\"3\"><button style=\"{{g.style}}\" onClick=\"{{g.pick}}\" disabled=\"{{g.disabled}}\" aria-pressed=\"{{g.on}}\">{{g.label}}</button></sc-for></span>\n<span style=\"flex-basis: 100%; color: #A9B8CD; font-size: 14px\">{{tierNote}}</span>\n</div>\n</sc-if>\n</sc-if>\n<sc-if value=\"{{stripLook}}\" hint-placeholder-val=\"{{ false }}\">\n<div style=\"padding: 12px 14px; display: flex; flex-wrap: wrap; gap: 10px 28px; align-items: center\">\n<sc-for list=\"{{switches}}\" as=\"w\" hint-placeholder-count=\"2\">\n<button style=\"display: flex; align-items: center; gap: 10px; background: none; border: none; padding: 4px 0; color: #E6EDF8; text-align: left\" onClick=\"{{w.toggle}}\" disabled=\"{{w.disabled}}\" aria-pressed=\"{{w.on}}\" title=\"{{w.desc}}\"><span style=\"{{w.pill}}\"><span style=\"{{w.knob}}\"></span></span><span style=\"font-weight: 600\">{{w.title}}</span><span style=\"{{w.stateStyle}}\">{{w.state}}</span></button>\n</sc-for>\n<span style=\"flex-basis: 100%; color: #7B8CA5; font-size: 13px\">{{stripHint}}</span>\n</div>\n</sc-if>\n</section>\n</sc-if>\n<section style=\"flex: 1 1 420px; min-width: 0; background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 7px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #A9B8CD\">FIGHT</div>\n<div style=\"padding: 12px 14px; display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 10px 12px; align-items: center\">\n<span style=\"color: #A9B8CD\">Game data</span><div style=\"display: flex; flex-wrap: wrap; gap: 6px\"><sc-for list=\"{{dataSeg}}\" as=\"s\" hint-placeholder-count=\"2\"><button style=\"{{s.style}}\" onClick=\"{{s.pick}}\" aria-pressed=\"{{s.on}}\">{{s.label}}</button></sc-for></div>\n<span style=\"color: #A9B8CD\">Fight style</span><sc-if value=\"{{fightStatic}}\" hint-placeholder-val=\"{{ true }}\"><span style=\"color: #E6EDF8\">Patchwerk, 5 min, varies 20%</span></sc-if><sc-if value=\"{{fightPick}}\" hint-placeholder-val=\"{{ false }}\"><select value=\"{{fight}}\" onChange=\"{{pickFight}}\" style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #E6EDF8; padding: 6px 8px; min-height: 36px\"><option value=\"Patchwerk\">Patchwerk, 5 min, varies 20%</option><option value=\"DungeonSlice\">Dungeon slice</option><option value=\"HecticAddCleanup\">Hectic add cleanup</option></select></sc-if>\n<span style=\"color: #A9B8CD\">Targets</span><div style=\"display: flex; flex-wrap: wrap; gap: 6px\"><sc-for list=\"{{tgtSeg}}\" as=\"s\" hint-placeholder-count=\"2\"><button style=\"{{s.style}}\" onClick=\"{{s.pick}}\" aria-pressed=\"{{s.on}}\">{{s.label}}</button></sc-for></div>\n<span style=\"color: #A9B8CD\">Iterations</span><sc-if value=\"{{fightStatic}}\" hint-placeholder-val=\"{{ true }}\"><span style=\"color: #E6EDF8\">10,000</span></sc-if><sc-if value=\"{{fightPick}}\" hint-placeholder-val=\"{{ false }}\"><div style=\"display: flex; flex-wrap: wrap; gap: 6px\"><sc-for list=\"{{iterSeg}}\" as=\"s\" hint-placeholder-count=\"2\"><button style=\"{{s.style}}\" onClick=\"{{s.pick}}\" aria-pressed=\"{{s.on}}\">{{s.label}}</button></sc-for></div></sc-if>\n</div>\n<div style=\"display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 0 14px 14px\">\n<span style=\"flex: 1 1 200px; color: #7B8CA5; font-size: 14px\">{{simLine}}</span>\n<button style=\"min-height: 40px; padding: 8px 22px; font-weight: 600; background: #2F6FB8; border: 1px solid #5B9DF0; color: #FFFFFF\" onClick=\"{{run}}\" disabled=\"{{runDisabled}}\">{{runLabel}}</button>\n</div>\n</section>\n<sc-if value=\"{{showDreBox}}\" hint-placeholder-val=\"{{ false }}\">\n<section style=\"flex: 1 1 100%; min-width: 0; background: #121A28; border: 1px solid #5E4E2A\">\n<div style=\"padding: 7px 14px; background: #1F1C17; border-bottom: 1px solid #5E4E2A; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #E8C46A\">WHAT-IF: NOT ANNOUNCED BY BLIZZARD</div>\n<div style=\"padding: 12px 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px\">\n<button style=\"display: flex; align-items: center; gap: 10px; background: none; border: none; padding: 4px 0; color: #E6EDF8; text-align: left\" onClick=\"{{dreCtl.toggle}}\" disabled=\"{{dreCtl.disabled}}\" aria-pressed=\"{{dreCtl.on}}\"><span style=\"{{dreCtl.pill}}\"><span style=\"{{dreCtl.knob}}\"></span></span><span style=\"font-size: 16px; font-weight: 600\">{{dreCtl.title}}</span></button>\n<span style=\"color: #A9B8CD; font-size: 14px\">{{dreCtl.desc}}</span>\n<span style=\"display: flex; align-items: center; gap: 6px\"><span style=\"color: #7B8CA5; font-size: 13px; margin-right: 2px\">{{dreCtl.durLabel}}</span><sc-for list=\"{{dreCtl.durs}}\" as=\"g\" hint-placeholder-count=\"3\"><button style=\"{{g.style}}\" onClick=\"{{g.pick}}\" disabled=\"{{g.disabled}}\" aria-pressed=\"{{g.on}}\">{{g.label}}</button></sc-for></span>\n<span style=\"{{dreCtl.stateStyle}}\">{{dreCtl.state}}</span>\n</div>\n</section>\n</sc-if>\n</div>\n</sc-if>\n\n<sc-if value=\"{{isRunning}}\" hint-placeholder-val=\"{{ false }}\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C; padding: 40px 24px; display: flex; flex-direction: column; gap: 10px; min-height: 240px; justify-content: center\">\n<div style=\"color: #E6EDF8; font-size: 18px\">{{progressText}}</div>\n<div style=\"height: 10px; background: #0C1320; border: 1px solid #2D3D5C\"><div style=\"height: 100%; width: {{pct}}%; background: #5B9DF0\"></div></div>\n<div style=\"color: #7B8CA5; font-size: 14px\">{{progressSub}}</div>\n</section>\n</sc-if>\n\n<sc-if value=\"{{isQuickResult}}\" hint-placeholder-val=\"{{ false }}\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 14px 16px; background: #172133; border-bottom: 1px solid #2D3D5C\">\n<div style=\"font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #3FC9F2\">{{resultKind}}</div><div style=\"font-size: 20px; font-weight: 600; color: #E6EDF8\">{{char.name}}</div><div style=\"color: #A9B8CD; font-size: 14px\">{{resultMeta}}</div>\n</div>\n<div style=\"padding: 20px 16px; display: flex; flex-wrap: wrap; gap: 14px 28px; align-items: center; border-bottom: 1px solid #223049\">\n<div><div style=\"font-size: 52px; font-weight: 700; color: #E6EDF8; line-height: 1\">{{q.dps}}</div><div style=\"color: #A9B8CD\">DPS <span style=\"color: #7B8CA5\">± {{q.err}}</span></div></div>\n<div style=\"display: flex; flex-wrap: wrap; gap: 6px\"><sc-for list=\"{{q.chips}}\" as=\"c\" hint-placeholder-count=\"2\"><span style=\"{{c.style}}\">{{c.label}}</span></sc-for></div>\n<span style=\"flex: 1\"></span>\n<div style=\"display: flex; flex-wrap: wrap; gap: 8px\">\n<sc-if value=\"{{hasReport}}\" hint-placeholder-val=\"{{ true }}\"><button style=\"background: #2F6FB8; border: 1px solid #5B9DF0; color: #FFFFFF; padding: 8px 14px; font-weight: 600\" onClick=\"{{openReport}}\">Full HTML report</button></sc-if>\n<button style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 8px 14px\" onClick=\"{{back}}\">Run again</button>\n<button style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 8px 14px\" onClick=\"{{share}}\">{{shareLabel}}</button>\n<button style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 8px 14px\" onClick=\"{{copyInput}}\">{{copyLabel}}</button>\n</div>\n</div>\n<div style=\"display: flex; gap: 24px; padding: 0 16px; border-bottom: 1px solid #223049\">\n<sc-for list=\"{{resTabs}}\" as=\"t\" hint-placeholder-count=\"2\"><button style=\"{{t.style}}\" onClick=\"{{t.pick}}\" aria-pressed=\"{{t.on}}\">{{t.label}}</button></sc-for>\n</div>\n<div style=\"{{summaryBox}}\">\n<div style=\"flex: 1 1 300px; min-width: 0\">\n<div style=\"font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #7B8CA5; margin-bottom: 8px\">SIMULATION DETAILS</div>\n<sc-for list=\"{{details}}\" as=\"d\" hint-placeholder-count=\"6\"><div style=\"display: flex; justify-content: space-between; gap: 12px; padding: 4px 0; border-bottom: 1px solid #1A2539; font-size: 14px\"><span style=\"color: #A9B8CD\">{{d.k}}</span><span style=\"color: #E6EDF8; text-align: right\">{{d.v}}</span></div></sc-for>\n</div>\n<div style=\"flex: 2 1 460px; min-width: 0\">\n<div style=\"font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #7B8CA5; margin-bottom: 8px\">TOP ABILITIES</div>\n<sc-for list=\"{{q.abilities}}\" as=\"a\" hint-placeholder-count=\"8\"><div style=\"display: grid; grid-template-columns: 26px 170px minmax(0, 1fr) 80px; gap: 10px; align-items: center; padding: 3px 0; font-size: 14px\" onMouseEnter=\"{{a.hover}}\" onMouseLeave=\"{{unhover}}\"><sc-if value=\"{{a.icon}}\" hint-placeholder-val=\"{{ false }}\"><img src=\"{{a.icon}}\" alt=\"\" style=\"width: 24px; height: 24px; border: 1px solid #2D3D5C\"></sc-if><sc-if value=\"{{a.noIcon}}\" hint-placeholder-val=\"{{ true }}\"><span style=\"width: 24px; height: 24px; border: 1px solid #2D3D5C; background: #172133\"></span></sc-if><span style=\"overflow: hidden; text-overflow: ellipsis; white-space: nowrap\">{{a.name}}</span><span style=\"height: 12px; background: #0C1320\"><span style=\"display: block; height: 100%; width: {{a.w}}%; background: #5B9DF0\"></span></span><span style=\"text-align: right; font-variant-numeric: tabular-nums; color: #E6EDF8\">{{a.dps}}</span></div></sc-for>\n</div>\n</div>\n<div id=\"tl-quick\" data-keep style=\"{{tlQuickBox}}\"></div>\n</section>\n</sc-if>\n\n<sc-if value=\"{{isCompareResult}}\" hint-placeholder-val=\"{{ false }}\">\n<div style=\"display: flex; gap: 24px; border-bottom: 1px solid #223049\">\n<sc-for list=\"{{cmpTabs}}\" as=\"t\" hint-placeholder-count=\"2\"><button style=\"{{t.style}}\" onClick=\"{{t.pick}}\" aria-pressed=\"{{t.on}}\">{{t.label}}</button></sc-for>\n</div>\n<div style=\"{{cmpResultsBox}}\">\n<div style=\"flex: 999 1 620px; min-width: 0; display: flex; flex-direction: column; gap: 16px\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C; padding: 18px 20px; display: flex; flex-direction: column; gap: 14px\">\n<div style=\"display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px\">\n<div style=\"display: flex; align-items: center; gap: 12px\"><svg width=\"26\" height=\"26\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#3FC9F2\" stroke-width=\"2\" aria-hidden=\"true\"><path d=\"M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0\"></path><circle cx=\"16\" cy=\"6\" r=\"2\"></circle><circle cx=\"10\" cy=\"12\" r=\"2\"></circle><circle cx=\"18\" cy=\"18\" r=\"2\"></circle></svg><span style=\"font-size: 30px; font-weight: 600; letter-spacing: 0.14em; color: #E6EDF8\">{{cmpTitle}}</span></div>\n<div style=\"text-align: right\"><div style=\"font-size: 32px; font-weight: 600; letter-spacing: 0.08em; color: #E6EDF8\">{{top.dps}} DPS</div><div style=\"color: #A9B8CD; font-size: 14px\">Top result</div></div>\n</div>\n<div style=\"display: flex; flex-wrap: wrap; align-items: center; gap: 16px\">\n<span style=\"width: 110px; height: 60px; flex: none; display: flex; align-items: center; justify-content: center; border: 2px solid #5B9DF0; color: #7FB1F5; font-size: 30px; font-weight: 600\">{{top.letter}}</span>\n<div style=\"flex: 1 1 300px; min-width: 0\"><div style=\"font-size: 22px; font-weight: 600; letter-spacing: 0.06em; color: #7FB1F5; text-transform: uppercase; overflow: hidden; text-overflow: ellipsis; white-space: nowrap\">{{top.name}}</div>\n<div style=\"display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px\"><sc-for list=\"{{top.chips}}\" as=\"c\" hint-placeholder-count=\"2\"><span style=\"font-size: 13px; padding: 2px 9px; border: 1px solid #3E6E9A; background: #172B47; color: #E6EDF8\">{{c.label}}</span></sc-for></div></div>\n<div style=\"text-align: right\"><div style=\"color: #E6EDF8\">{{top.who}}</div><span style=\"display: inline-block; margin-top: 6px; padding: 2px 10px; border-radius: 10px; background: #2F6FB8; color: #FFFFFF; font-weight: 600\">{{top.ilvl}}</span></div>\n</div>\n</section>\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 9px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; color: #C9D4E5\">DPS</div>\n<div style=\"padding: 10px 24px 16px; background: #0C1320\">\n<sc-for list=\"{{cmpRows}}\" as=\"r\" hint-placeholder-count=\"3\">\n<div style=\"padding: 10px 0 6px\">\n<div style=\"display: grid; grid-template-columns: minmax(0, 1fr) 110px 80px; gap: 14px; align-items: baseline\">\n<span style=\"text-align: right; color: #E6EDF8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap\"><span style=\"color: #7B8CA5; margin-right: 6px\">{{r.letter}}</span>{{r.name}}</span>\n<span style=\"color: #E8C46A; font-weight: 600; font-variant-numeric: tabular-nums\">{{r.dps}}</span>\n<span style=\"color: {{r.pctColor}}; font-size: 14px\">{{r.pct}}</span>\n</div>\n<div style=\"height: 14px; margin-top: 6px; background: #121A28\"><div style=\"{{r.bar}}\"></div></div>\n</div>\n</sc-for>\n</div>\n</section>\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 9px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; color: #C9D4E5\">SimC notifications</div>\n<div style=\"margin: 12px 14px 14px; padding: 10px 12px; background: #0C1320; border: 1px solid #2D3D5C; font-family: Consolas, monospace; font-size: 12px; line-height: 1.6; color: #C9D4E5; max-height: 150px; overflow: auto\">\n<sc-for list=\"{{logs}}\" as=\"l\" hint-placeholder-count=\"3\"><div>{{l.text}}</div></sc-for>\n</div>\n</section>\n</div>\n<div style=\"flex: 1 1 280px; min-width: 0; display: flex; flex-direction: column; gap: 16px\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 9px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; color: #C9D4E5\">Report options</div>\n<div style=\"padding: 14px; display: flex; flex-direction: column; gap: 14px\">\n<button style=\"align-self: flex-start; background: #3E8E4E; border: 1px solid #6FCB7F; color: #FFFFFF; padding: 8px 16px; font-weight: 600; letter-spacing: 0.06em\" onClick=\"{{back}}\">RUN SIM AGAIN</button>\n<button style=\"display: flex; align-items: center; gap: 10px; background: none; border: none; padding: 0; color: #E6EDF8; font-weight: 600\" onClick=\"{{toggleRel}}\" aria-pressed=\"{{rel}}\"><span style=\"{{relBox}}\">{{relMark}}</span>Relative DPS</button>\n<button style=\"align-self: flex-start; background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 6px 12px\" onClick=\"{{share}}\">{{shareLabel}}</button>\n<button style=\"align-self: flex-start; background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 6px 12px\" onClick=\"{{copyInput}}\">{{copyLabel}}</button>\n</div>\n</section>\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 9px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; color: #C9D4E5\">Simulation details</div>\n<div style=\"padding: 12px 14px\">\n<div style=\"font-size: 16px; font-weight: 600; letter-spacing: 0.12em; color: #E6EDF8\">{{cmpTitle}}</div>\n<div style=\"color: #A9B8CD; font-size: 14px; margin-bottom: 8px\">{{fightLine}}</div>\n<sc-for list=\"{{cmpDetails}}\" as=\"d\" hint-placeholder-count=\"7\"><div style=\"display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-top: 1px solid #1A2539; font-size: 14px\"><span style=\"color: #A9B8CD\">{{d.k}}</span><span style=\"color: #E6EDF8; text-align: right\">{{d.v}}</span></div></sc-for>\n<sc-if value=\"{{hasReport}}\" hint-placeholder-val=\"{{ true }}\"><div style=\"padding-top: 10px; border-top: 1px solid #1A2539; text-align: center\"><a href=\"#full-report\" onClick=\"{{openReport}}\" style=\"color: #E8C46A; font-weight: 600\">Full HTML report</a></div></sc-if>\n</div>\n</section>\n</div>\n</div>\n<div id=\"tl-compare\" data-keep style=\"{{tlCompareBox}}\"></div>\n</sc-if>\n\n<sc-if value=\"{{isTree}}\" hint-placeholder-val=\"{{ false }}\">\n<section style=\"background: #121A28; border: 1px solid #2D3D5C\">\n<div style=\"padding: 7px 14px; background: #1A2539; border-bottom: 1px solid #2D3D5C; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; color: #A9B8CD; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px\"><span>NEW TALENT BUILD</span><span style=\"letter-spacing: 0; font-weight: 400\">{{treeTotals}}</span></div>\n<div style=\"padding: 12px 14px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; border-bottom: 1px solid #223049\">\n<span style=\"color: #A9B8CD\">Build name</span><input value=\"{{treeName}}\" onChange=\"{{renameTree}}\" aria-label=\"Build name\" style=\"width: 220px; background: #0C1320; border: 1px solid #2D3D5C; color: #E6EDF8; font: inherit; font-size: 14px; padding: 5px 8px\"><span style=\"width: 100%; height: 0\"></span>\n<span style=\"color: #A9B8CD\">Start from</span>\n<sc-for list=\"{{startSeg}}\" as=\"s\" hint-placeholder-count=\"3\"><button style=\"{{s.style}}\" onClick=\"{{s.pick}}\" aria-pressed=\"{{s.on}}\">{{s.label}}</button></sc-for>\n<input placeholder=\"or paste a talent string\" value=\"{{pasteTalents}}\" onChange=\"{{pasteTalentsEdit}}\" style=\"flex: 1 1 260px; min-width: 0; background: #0C1320; border: 1px solid #2D3D5C; color: #E6EDF8; font-size: 14px; padding: 7px 8px\">\n<span style=\"width: 100%; height: 0\"></span>\n<span style=\"color: #A9B8CD\">Hero talents</span>\n<sc-for list=\"{{heroSeg}}\" as=\"s\" hint-placeholder-count=\"2\"><button style=\"{{s.style}}\" onClick=\"{{s.pick}}\" aria-pressed=\"{{s.on}}\">{{s.label}}</button></sc-for>\n<span style=\"flex: 1\"></span>\n<span style=\"color: #7B8CA5; font-size: 13px\">Click a talent to add a point, right-click to take one back.</span>\n</div>\n<div style=\"padding: 14px; display: flex; flex-wrap: wrap; gap: 14px; justify-content: center\">\n<sc-for list=\"{{panels}}\" as=\"p\" hint-placeholder-count=\"3\">\n<div style=\"background: #0F1622; border: 1px solid #223049; padding: 10px\">\n<div style=\"display: flex; justify-content: space-between; gap: 12px; margin-bottom: 6px; font-size: 12px; font-weight: 600; letter-spacing: 0.08em\"><span style=\"color: #A9B8CD\">{{p.title}}</span><span style=\"{{p.countStyle}}\">{{p.count}}</span></div>\n<div style=\"{{p.box}}\">\n<sc-for list=\"{{p.lines}}\" as=\"l\" hint-placeholder-count=\"10\"><div style=\"{{l.style}}\"></div></sc-for>\n<sc-for list=\"{{p.gates}}\" as=\"g\" hint-placeholder-count=\"2\"><div style=\"{{g.style}}\"><span style=\"{{g.labelStyle}}\">{{g.label}}</span></div></sc-for>\n<sc-for list=\"{{p.nodes}}\" as=\"n\" hint-placeholder-count=\"20\">\n<div style=\"{{n.wrap}}\" title=\"{{n.tip}}\">\n<sc-for list=\"{{n.parts}}\" as=\"o\" hint-placeholder-count=\"1\"><button style=\"{{o.style}}\" onClick=\"{{o.add}}\" onContextMenu=\"{{o.remove}}\" onMouseEnter=\"{{o.hover}}\" onMouseLeave=\"{{unhover}}\" aria-label=\"{{o.name}}\"><sc-if value=\"{{o.icon}}\" hint-placeholder-val=\"{{ false }}\"><img src=\"{{o.icon}}\" alt=\"\" style=\"{{o.imgStyle}}\"></sc-if><sc-if value=\"{{o.noIcon}}\" hint-placeholder-val=\"{{ true }}\">{{o.abbr}}</sc-if></button></sc-for>\n<span style=\"{{n.rankStyle}}\">{{n.rank}}</span>\n</div>\n</sc-for>\n</div>\n</div>\n</sc-for>\n</div>\n<div style=\"padding: 10px 14px; border-top: 1px solid #223049; display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center\">\n<span style=\"{{focusStyle}}\">{{focusText}}</span>\n</div>\n<div style=\"padding: 0 14px 14px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center\">\n<span style=\"color: #A9B8CD\">Talent string</span>\n<input value=\"{{treeString}}\" readOnly=\"{{ true }}\" style=\"flex: 1 1 400px; min-width: 0; background: #0C1320; border: 1px solid #2D3D5C; color: #C9D4E5; font-family: Consolas, monospace; font-size: 12px; padding: 7px 8px\">\n<button style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 6px 12px\" onClick=\"{{copyTreeString}}\">Copy</button>\n<button style=\"{{saveStyle}}\" onClick=\"{{saveBuild}}\" disabled=\"{{saveDisabled}}\">{{saveLabel}}</button>\n<button style=\"background: #1A2539; border: 1px solid #2D3D5C; color: #C9D4E5; padding: 6px 12px\" onClick=\"{{back}}\">Cancel</button>\n</div>\n</section>\n</sc-if>\n</main>\n<footer style=\"margin-top: auto; padding: 14px 32px; border-top: 1px solid #223049; background: #0C1320; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; color: #7B8CA5; font-size: 13px\">\n<span>Runs in your browser. Built on SimulationCraft (GPL-3); <a href=\"{{engineHref}}\" target=\"_blank\" rel=\"noopener\">source of this build</a>.</span>\n<a href=\"{{discordHref}}\" target=\"_blank\" rel=\"noopener\">Questions and feedback on Discord</a>\n</footer>\n<sc-if value=\"{{tip.show}}\" hint-placeholder-val=\"{{ false }}\">\n<div style=\"{{tip.style}}\" role=\"tooltip\">\n<div style=\"display: flex; gap: 10px; align-items: center\"><sc-if value=\"{{tip.icon}}\" hint-placeholder-val=\"{{ false }}\"><img src=\"{{tip.icon}}\" alt=\"\" style=\"width: 38px; height: 38px; border: 1px solid #3E6E9A\"></sc-if><div><div style=\"font-size: 16px; font-weight: 600; color: #FFFFFF\">{{tip.title}}</div><div style=\"font-size: 13px; color: #A9B8CD\">{{tip.sub}}</div></div></div>\n<sc-for list=\"{{tip.meta}}\" as=\"m\" hint-placeholder-count=\"2\"><div style=\"font-size: 13px; color: #E6EDF8\">{{m.text}}</div></sc-for>\n<div style=\"margin-top: 6px; font-size: 13px; line-height: 1.45; color: #F2C14E; white-space: pre-line\">{{tip.body}}</div>\n</div>\n</sc-if>\n</div>";
window.makeBoard = function (T, P, I, Bin) {
  const Q = {}, C = {}, D = {}, B = Bin || [];

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const SEG_ON = 'background: #1A3253; border: 1px solid #5B9DF0; color: #E6EDF8; padding: 6px 12px; min-height: 36px';
const SEG_OFF = 'background: #1A2539; border: 1px solid #2D3D5C; color: #A9B8CD; padding: 6px 12px; min-height: 36px';
const PILL = (on, off) => 'flex: none; position: relative; display: inline-block; width: 44px; height: 24px; box-sizing: border-box; border-radius: 12px; ' + (off ? 'background: #121A28; border: 1px dashed #3A4C6E' : on ? 'background: #2F6FB8; border: 1px solid #5B9DF0' : 'background: #0C1320; border: 1px solid #3A4C6E');
const KNOB = (on, off) => 'position: absolute; top: 3px; left: ' + (on ? '23px' : '3px') + '; width: 16px; height: 16px; border-radius: 8px; background: ' + (off ? '#3A4C6E' : on ? '#FFFFFF' : '#7B8CA5');
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const S = 0.09, NODE = 40;
const BY_ID = {};
for (const n of T.nodes) BY_ID[n.id] = n;
const PARENTS = {}, CHILDREN = {};
for (const [a, b] of T.edges) { (PARENTS[b] = PARENTS[b] || []).push(a); (CHILDREN[a] = CHILDREN[a] || []).push(b); }
const SEL = T.nodes.find((n) => n.t === 'x');
const CAPS = { c: 34, s: 34, h: 13 };
const maxRank = (n, choice) => (n.ty === 1 ? n.e.reduce((s, e) => s + e[1], 0) : n.e[Math.min(choice || 0, n.e.length - 1)][1]);
const abbr = (name) => name.split(/[\s:'-]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
function cloneTaken(t) { const o = {}; for (const k in t) o[k] = Object.assign({}, t[k]); return o; }
function blankTaken(sub) {
  const o = {};
  for (const n of T.nodes) if (n.g) o[n.id] = { rank: 1, choice: 0, granted: true };
  if (SEL) o[SEL.id] = { rank: 1, choice: SEL.e.findIndex((e) => e[2] === sub), granted: false };
  return o;
}
function heroSubOf(taken) { const s = SEL && taken[SEL.id]; return s ? SEL.e[s.choice][2] : 0; }
const inScope = (n, sub) => n.t !== 'h' || n.sub === sub;
function spent(taken, tree, sub) { let s = 0; for (const n of T.nodes) { const k = taken[n.id]; if (k && !k.granted && n.t === tree && inScope(n, sub)) s += k.rank; } return s; }
function spentAbove(taken, tree, req) { let s = 0; for (const n of T.nodes) { const k = taken[n.id]; if (k && !k.granted && n.t === tree && n.req < req) s += k.rank; } return s; }
function gateOpen(taken, n, sub) { return n.t === 'h' ? n.sub === sub : !n.req || spentAbove(taken, n.t, n.req) >= n.req; }
function parentOk(taken, n) {
  const ps = PARENTS[n.id];
  if (!ps || !ps.length) return true;
  return ps.some((p) => taken[p] && taken[p].rank >= maxRank(BY_ID[p], taken[p].choice));
}
function legal(taken) {
  const sub = heroSubOf(taken);
  for (const t of ['c', 's', 'h']) if (spent(taken, t, sub) > CAPS[t]) return false;
  for (const id in taken) {
    const n = BY_ID[id], k = taken[id];
    if (!n || n.t === 'x' || k.granted) continue;
    if (!inScope(n, sub) || !gateOpen(taken, n, sub) || !parentOk(taken, n) || k.rank > maxRank(n, k.choice)) return false;
  }
  return true;
}
function encode(taken) {
  const bits = [];
  const put = (n, v) => { for (let i = 0; i < n; i++) bits.push((v >> i) & 1); };
  put(8, 2); put(16, 263); for (let i = 0; i < 128; i++) bits.push(0);
  for (const id of T.order) {
    const k = taken[id], n = BY_ID[id];
    if (!k || !n) { put(1, 0); continue; }
    put(1, 1);
    if (k.granted) { put(1, 0); continue; }
    put(1, 1);
    if (k.rank === maxRank(n, k.choice)) put(1, 0); else { put(1, 1); put(6, k.rank); }
    if (n.ty === 2 || n.ty === 3) { put(1, 1); put(2, k.choice); } else put(1, 0);
  }
  while (bits.length % 6) bits.push(0);
  let s = '';
  for (let i = 0; i < bits.length; i += 6) { let v = 0; for (let j = 0; j < 6; j++) v |= bits[i + j] << j; s += B64[v]; }
  return s;
}
const DEFAULT_ACTORS = [{ build: 'sb', dw: false, ad: false, name: 'SimC today' }, { build: 'sb', dw: true, ad: true, name: 'Doom Winds + Arc Discharge' }, { build: 'totemic', dw: true, ad: true, name: 'Totemic talents' }];
const sameSetup = (list) => list.length === 3 && list.every((a, i) => a.build === DEFAULT_ACTORS[i].build && a.dw === DEFAULT_ACTORS[i].dw && a.ad === DEFAULT_ACTORS[i].ad);
// Tier boards: Season 3 pieces take the place of the Season 2 set the bundled gear wears (never stacked). Five tier
// slots: Season 3 2pc keeps Season 2 2pc (a 2+2 mix), Season 3 4pc turns Season 2 off.
const TIER_ACTORS = [{ build: 'sb', dw: false, ad: false, tier: 0, name: 'SimC today' }, { build: 'sb', dw: true, ad: true, tier: 0, name: 'Doom Winds + Arc Discharge' },
  { build: 'sb', dw: true, ad: true, tier: 4, name: 'Season 3 4pc' }, { build: 'sb', dw: true, ad: true, tier: 2, name: 'Season 3 2pc + Season 2 2pc' }];
const TIER_CHIP = { 2: 'Season 3 2pc + Season 2 2pc', 4: 'Season 3 4pc' };
const MINI = (on, off) => 'padding: 2px 8px; min-height: 28px; font-size: 13px; background: ' + (on ? '#1A3253' : '#1A2539') + '; border: 1px solid ' + (on ? '#5B9DF0' : '#2D3D5C') + '; color: ' + (on ? '#E6EDF8' : off ? '#56657F' : '#A9B8CD');
const sameTier = (list) => list.length === 4 && list.every((a, i) => a.build === TIER_ACTORS[i].build && a.dw === TIER_ACTORS[i].dw && a.ad === TIER_ACTORS[i].ad && (a.tier || 0) === TIER_ACTORS[i].tier);
const TIER_PICKS = [[0, 'Equipped set'], [2, 'Season 3 2pc'], [4, 'Season 3 4pc']];
// Build picker boards (Arc, Dec 10): the SimC lead's 12.2 builds (talents + APL) in every set version (S2 4pc = the
// gear; S3 4pc and S2 2pc + S3 2pc by the swap lines) next to simc's two default profiles. B holds real runs.
const VERSIONS = [[0, 'S2 4pc'], [4, 'S3 4pc'], [2, 'S2 2pc + S3 2pc']];
const VSHORT = { 0: 'S2 4pc', 4: 'S3 4pc', 2: '2+2' };
// DRE toggle boards (Arc, Dec 11, a what-if): D holds the DRE build and its runs (D.q, keyed like Q). The page gets
// D = {}, so nothing here reaches it until a board is picked and built.
const buildOf = (id) => B.find((b) => b.id === id) || (D.build && D.build.id === id ? D.build : null);
const QD = (k) => Q[k] || (D.q && D.q[k]) || null;
const DRE_DURS = [6, 7, 8];
// The DRE build cards (Stormbringer ST / AoE with DRE in place of Ascendance): the switch replaces their proc roll, off =
// today's proc. Board X (box) still puts DRE on sb_st / sb_aoe itself.
const DRE_BUILDS = { sb_dre: 1, sb_dre_aoe: 1 };
const dreSuf = (id, dre) => (DRE_BUILDS[id] ? '_dre' + (dre || 0) : dre ? '_dre' + dre : '');
const dreName = (id, dre) => (DRE_BUILDS[id] ? (dre ? ', rising ' + dre + ' s' : ', today') : dre ? ', DRE ' + dre + ' s' : '');
const bestVer = (b, t) => { let best = 0, dps = -1; for (const [v] of VERSIONS) { const d = b && b.v[v] ? b.v[v]['t' + t] || 0 : 0; if (d > dps) { dps = d; best = v; } } return best; };
const actorFor = (id, v, dre) => { const b = buildOf(id); return Object.assign({ build: id, tier: v, dw: true, ad: true, src: 'build', name: (b ? b.label : id) + ', ' + VSHORT[v] + dreName(id, dre) }, dre != null ? { dre } : {}); };
const BUILD_ACTORS = [actorFor('sb_st', 0), actorFor('sb_aoe', 0)];
const PAIRS = [['Stormbringer ST vs AoE', [['sb_st', 0], ['sb_aoe', 0]]], ['Totemic ST vs AoE', [['tt_st', 4], ['tt_aoe', 4]]],
  ['Stormbringer ST vs Hot Hand', [['sb_st', 0], ['sb_hh', 4]]], ['Stormbringer ST: S2 vs S3 vs 2+2', [['sb_st', 0], ['sb_st', 4], ['sb_st', 2]]],
  ['Stormbringer builds vs default', [['sb', 0], ['sb_st', 0], ['sb_aoe', 0], ['sb_hh', 4]]], ['Totemic builds vs default', [['totemic', 4], ['tt_st', 4], ['tt_aoe', 4]]]];
const qkey = (a, t) => 'ptr_' + a.build + '_t' + t + '_dw' + (a.dw ? 1 : 0) + '_ad' + (a.ad ? 1 : 0) + (a.tier ? '_s3' + a.tier : '') + dreSuf(a.build, a.dre);
// Quick Sim starts on the best single-target build x set of the recorded runs (Arc, Dec 10), until the user picks.
// A what-if build never opens the page.
const topST = () => { let top = null; for (const b of B) if (b.group !== 'What-if') for (const [v] of VERSIONS) { const d = b.v[v] && b.v[v].t1; if (d && (!top || d > top.dps)) top = { id: b.id, ver: v, dps: d }; } return top; };
const iconUrl =(fdid) => (fdid && I.files[fdid]) || '';
const tipOf = (sid) => I.tips[sid] || null;
function tipPos(ev) {
  const W = (typeof window !== 'undefined' && window.innerWidth) || 1440, H = (typeof window !== 'undefined' && window.innerHeight) || 900;
  const x = ev && ev.clientX != null ? ev.clientX : 0, y = ev && ev.clientY != null ? ev.clientY : 0;
  return { x: x + 360 > W ? Math.max(8, x - 352) : x + 16, y: y + 260 > H ? Math.max(8, H - 270) : y + 16 };
}
class Component extends DCLogic {
  state = { mode: null, screen: null, profile: 'sb', data: 'ptr', targets: 1, dw: true, ad: true, tier: 4, pct: 0, ran: null,
    actors: null, custom: [], names: {}, tree: null, focus: null, msg: '', rel: true, tip: null, resTab: 'summary', cmpTab: 'results', ver: null, dre: 0, dreDur: 6 };
  buildStyle() { const v = this.variant(); return /^(buildCards|dre)/.test(v) ? 'cards' : /^buildList/.test(v) ? 'list' : ''; }
  // DRE what-if boards: a third switch card ('switch'), a toggle on a DRE build card ('card'), or its own box ('box').
  dreStyle() { const v = this.variant(); return v === 'dreSwitch' ? 'switch' : v === 'dreCard' ? 'card' : v === 'dreBox' ? 'box' : ''; }
  // The switch (V) acts on the DRE build cards: it replaces DRE's proc roll, it never takes Ascendance away (Arc, Dec 12).
  dreOk(id) { const d = this.dreStyle(); return d === 'card' ? id === 'sb_dre' : d === 'switch' ? !!DRE_BUILDS[id] : !!d && (id === 'sb_st' || id === 'sb_aoe'); }
  dreActor(a) { return this.dreOk(a.build); }
  // Compare's chip row: the boards set a whole pair of actors; the page adds one build as one more actor (addChips).
  addChips() { return false; }
  dreActors() {
    const d = this.dreStyle();
    return d === 'card' ? [actorFor('sb_st', 0), actorFor('sb_dre', 0, 6), actorFor('sb_dre', 0, 0)]
      : [actorFor('sb_st', 0), ...DRE_DURS.map((n) => actorFor(d === 'switch' ? 'sb_dre' : 'sb_st', 0, n))];
  }
  profile() { const t = this.buildStyle() && !this.state.picked ? topST() : null; return t ? t.id : this.state.profile; }
  buildVer() {
    const t = this.buildStyle() && !this.state.picked ? topST() : null;
    return this.state.ver != null ? this.state.ver : t ? t.ver : bestVer(buildOf(this.profile()), this.state.targets);
  }
  componentWillUnmount() { clearInterval(this.timer); }
  set(p) { this.setState(p); }
  variant() { return this.props.variant ?? 'quickCards'; }
  tierStyle() { const v = this.variant(); return /^tierSwitch/.test(v) ? 'switch' : /^tierChoice/.test(v) ? 'choice' : ''; }
  mode() { const v = this.variant(); return this.state.mode || (v === 'compareResult' || v === 'talents' || /Compare$/.test(v) ? 'compare' : 'quick'); }
  screen() { const v = this.variant(); return this.state.screen || (v === 'quickResult' || v === 'compareResult' ? 'result' : v === 'talents' ? 'tree' : 'setup'); }
  builds() { const nm = this.state.names || {}; return [{ id: 'sb', label: nm.sb || 'Stormbringer (your import)', taken: T.builds.sb }, { id: 'totemic', label: nm.totemic || 'Totemic (default build)', taken: T.builds.totemic }].concat(this.state.custom.map((b) => Object.assign({}, b, { label: nm[b.id] || b.label }))); }
  actors() { return this.state.actors || (this.dreStyle() ? this.dreActors() : this.buildStyle() ? BUILD_ACTORS : this.tierStyle() ? TIER_ACTORS : DEFAULT_ACTORS); }
  setActorDre(i, dre) {
    const list = this.actors().slice(), a = list[i], auto = a.name === actorFor(a.build, a.tier || 0, a.dre).name;
    list[i] = Object.assign({}, a, { dre }, dre ? { dreDur: dre } : {}, auto ? { name: actorFor(a.build, a.tier || 0, dre).name } : {});
    this.set({ actors: list });
  }
  tree() { return this.state.tree || { taken: cloneTaken(T.builds.sb || {}), start: 'sb', name: 'Copy of Stormbringer' }; }
  seg(list, field) { return list.map(([v, label]) => ({ label, title: '', on: this.state[field] === v, style: this.state[field] === v ? SEG_ON : SEG_OFF, pick: () => this.set({ [field]: v }) })); }
  // Hooks the real page overrides; the board answers from its recorded runs.
  quickResult(key) { return QD(key); }
  compareResult(ran) {
    // Build boards: each actor is its own recorded run (build x version x switches x targets).
    if (this.buildStyle()) {
      const base = C['t' + ran.targets];
      return base && Object.assign({}, base, { actors: ran.actors.map((a) => { const r = QD(qkey(a, ran.targets)); return { name: a.name, label: a.name, dps: r ? r.dps : 0, err: r ? r.err : 0, sd: 0 }; }) });
    }
    return C[(this.tierStyle() ? 'tier_t' : 't') + ran.targets];
  }
  compareMatches(ran) {
    if (this.buildStyle()) return ran.data === 'ptr' && ran.actors.every((a) => QD(qkey(a, ran.targets)));
    return (this.tierStyle() ? sameTier(ran.actors) : sameSetup(ran.actors)) && ran.data === 'ptr';
  }
  profileKey(mode, screen, ran) { const k = mode === 'compare' ? 'sb' : (screen === 'result' ? ran.profile : this.profile()); const b = buildOf(k); return b ? b.char : k; }
  run() {
    clearInterval(this.timer);
    this.setState({ screen: 'running', pct: 0, ran: { mode: this.mode(), profile: this.profile(), data: this.state.data, targets: this.state.targets, dw: this.state.dw, ad: this.state.ad, tier: this.buildStyle() ? this.buildVer() : this.tierStyle() ? this.state.tier : 0, dre: this.dreOk(this.profile()) ? this.state.dre || 0 : 0, actors: this.actors() } });
    this.timer = setInterval(() => { const pct = this.state.pct + 5; if (pct >= 100) { clearInterval(this.timer); this.setState({ screen: 'result', pct: 100 }); } else this.setState({ pct }); }, 80);
  }
  addPoint(n, choice) {
    const tr = this.tree(), taken = cloneTaken(tr.taken), sub = heroSubOf(taken), k = taken[n.id];
    const name = n.e[Math.min(choice, n.e.length - 1)][0];
    if (k && k.granted) return this.set({ focus: n.id, msg: name + ' comes with the build.' });
    if (k && (n.ty === 2) && k.choice !== choice) { taken[n.id].choice = choice; return this.set({ tree: Object.assign({}, tr, { taken }), focus: n.id, msg: '' }); }
    if (k && k.rank >= maxRank(n, k.choice)) return this.set({ focus: n.id, msg: name + ' is already at full rank.' });
    if (!inScope(n, sub)) return this.set({ focus: n.id, msg: 'Pick ' + n.subName + ' above to use this hero tree.' });
    if (!gateOpen(taken, n, sub)) return this.set({ focus: n.id, msg: 'Locked: spend ' + (n.req - spentAbove(taken, n.t, n.req)) + ' more points above this row first.' });
    if (!parentOk(taken, n)) return this.set({ focus: n.id, msg: 'Locked: fill a talent that leads here first.' });
    if (spent(taken, n.t, sub) >= CAPS[n.t]) return this.set({ focus: n.id, msg: 'No points left in this tree.' });
    taken[n.id] = k ? Object.assign(k, { rank: k.rank + 1 }) : { rank: 1, choice, granted: false };
    this.set({ tree: Object.assign({}, tr, { taken }), focus: n.id, msg: '' });
  }
  removePoint(n, ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    const tr = this.tree(), taken = cloneTaken(tr.taken), k = taken[n.id];
    if (!k || k.granted) return;
    if (k.rank > 1) taken[n.id].rank = k.rank - 1; else delete taken[n.id];
    if (!legal(taken)) return this.set({ focus: n.id, msg: 'Talents below depend on this one: take those back first.' });
    this.set({ tree: Object.assign({}, tr, { taken }), focus: n.id, msg: '' });
  }
  panels(taken) {
    const sub = heroSubOf(taken);
    const defs = [['c', 'CLASS', null], ['h', (T.heroNames && T.heroNames[sub] || 'HERO').toUpperCase(), sub], ['s', 'ENHANCEMENT', null]];
    return defs.map(([t, title, hsub]) => {
      const ns = T.nodes.filter((n) => n.t === t && (t !== 'h' || n.sub === hsub));
      const minx = Math.min(...ns.map((n) => n.x)), miny = Math.min(...ns.map((n) => n.y));
      const maxx = Math.max(...ns.map((n) => n.x)), maxy = Math.max(...ns.map((n) => n.y));
      const px = (n) => Math.round((n.x - minx) * S) + 4, py = (n) => Math.round((n.y - miny) * S) + 4;
      const w = Math.round((maxx - minx) * S) + NODE + 8, h = Math.round((maxy - miny) * S) + NODE + 8;
      const ids = new Set(ns.map((n) => n.id));
      const lines = T.edges.filter(([a, b]) => ids.has(a) && ids.has(b)).map(([a, b]) => {
        const A = BY_ID[a], Bn = BY_ID[b], lit = taken[a] && taken[b];
        const x1 = px(A) + NODE / 2, y1 = py(A) + NODE / 2, dx = px(Bn) + NODE / 2 - x1, dy = py(Bn) + NODE / 2 - y1;
        return { style: 'position: absolute; left: ' + x1 + 'px; top: ' + (y1 - 1) + 'px; width: ' + Math.round(Math.hypot(dx, dy)) + 'px; height: 2px; transform-origin: 0 50%; transform: rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + 'deg); background: ' + (lit ? '#3FC9F2' : '#2D3D5C') };
      });
      const gates = [...new Set(ns.filter((n) => n.req && t !== 'h').map((n) => n.req))].map((req) => {
        const top = Math.min(...ns.filter((n) => n.req === req).map(py)) - 8, open = spentAbove(taken, t, req) >= req;
        return { label: (open ? 'open: ' : 'spend ') + req + ' above', style: 'position: absolute; left: 0; right: 0; top: ' + top + 'px; border-top: 1px dashed ' + (open ? '#3E6E9A' : '#6B5A2A'),
          labelStyle: 'position: absolute; right: 0; top: -9px; font-size: 10px; padding: 0 4px; background: #0F1622; color: ' + (open ? '#7B8CA5' : '#E8C46A') };
      });
      const nodes = ns.map((n) => {
        const k = taken[n.id], max = maxRank(n, k ? k.choice : 0), rank = k ? k.rank : 0;
        const can = !k && gateOpen(taken, n, sub) && parentOk(taken, n) && spent(taken, t, sub) < CAPS[t];
        const full = k && rank >= max, part = k && !full;
        const border = k && k.granted ? '#E8C46A' : full ? '#3FC9F2' : part ? '#5B9DF0' : can ? '#6FCB7F' : '#2D3D5C';
        const bg = k ? '#1A3253' : '#121A28', color = k || can ? '#E6EDF8' : '#56657F';
        const choice = n.ty === 2 && n.e.length > 1;
        const parts = (choice ? n.e : [n.e[0]]).map((e, i) => {
          const picked = k && k.choice === i;
          const icon = iconUrl(I.entry[e[4]] || I.spell[e[3]]);
          const lit = k && (!choice || picked);
          const rankText = n.ty === 3 ? 'Hero talents' : 'Rank ' + (lit ? rank : 0) + '/' + e[1] + (choice ? ' · choice node' : '') +
            (!k && n.req && n.t !== 'h' && !gateOpen(taken, n, sub) ? ' · needs ' + n.req + ' points above' : '');
          return { abbr: abbr(e[0]), name: e[0], add: () => this.addPoint(n, choice ? i : 0), remove: (ev) => this.removePoint(n, ev),
            icon, noIcon: !icon,
            imgStyle: 'display: block; width: 100%; height: 100%; object-fit: cover; ' + (lit ? '' : can || (k && choice) ? 'filter: grayscale(0.6) brightness(0.7)' : 'filter: grayscale(1) brightness(0.4)'),
            hover: (ev) => this.set({ tip: Object.assign({ sid: e[3], title: e[0], sub: rankText, icon }, tipPos(ev)) }),
            style: 'width: ' + (choice ? NODE / 2 : NODE) + 'px; height: ' + NODE + 'px; box-sizing: border-box; padding: 0; overflow: hidden; font-size: ' + (choice ? 10 : 12) + 'px; font-weight: 700; border: 1px solid ' + border +
              '; border-radius: ' + (choice ? (i ? '0 8px 8px 0' : '8px 0 0 8px') : '6px') + '; background: ' + (choice && k && !picked ? '#121A28' : bg) + '; color: ' + (choice && k && !picked ? '#56657F' : color) };
        });
        return { parts, rank: n.ty === 3 ? '' : rank + '/' + max, tip: n.e.map((e) => e[0]).join(' / '),
          wrap: 'position: absolute; left: ' + px(n) + 'px; top: ' + py(n) + 'px; display: flex',
          rankStyle: 'position: absolute; right: -6px; bottom: -7px; font-size: 10px; padding: 0 3px; background: #0F1622; color: ' + (full ? '#3FC9F2' : '#7B8CA5') };
      });
      const s = spent(taken, t, sub);
      return { title, count: s + ' / ' + CAPS[t], countStyle: 'color: ' + (s === CAPS[t] ? '#6FCB7F' : '#E6EDF8'), w, h, lines, gates, nodes,
        box: 'position: relative; width: ' + w + 'px; height: ' + h + 'px' };
    });
  }
  renderVals() {
    const s = this.state, mode = this.mode(), screen = this.screen(), variant = this.variant();
    const ran = s.ran || { mode, profile: this.profile(), data: s.data, targets: s.targets, dw: s.dw, ad: s.ad, actors: this.actors() };
    const prof = this.profileKey(mode, screen, ran);
    const ch = (P.char || {})[prof] || { name: '', line: '', ilvl: '', gear: [] };
    const ptr = s.data === 'ptr';
    const sw = (key, title, desc, on, toggle) => ({ title, desc, on: on && ptr, disabled: !ptr, toggle,
      pill: PILL(on && ptr, !ptr), knob: KNOB(on && ptr, !ptr), state: !ptr ? '12.2 data only' : on ? 'On: as on 12.2 PTR' : 'Off: as SimC today',
      stateStyle: 'font-size: 13px; color: ' + (!ptr ? '#7B8CA5' : on ? '#6FCB7F' : '#7B8CA5'),
      card: 'display: flex; flex-direction: column; gap: 8px; padding: 14px; text-align: left; color: inherit; background: ' + (on && ptr ? '#172B47' : '#172133') + '; border: 1px solid ' + (on && ptr ? '#5B9DF0' : '#2D3D5C') });
    const switches = [
      sw('dw', '12.2 Doom Winds proc', 'Ascendance builds: each spender raises the Doom Winds proc chance, and a proc lasts 4 s.', s.dw, () => this.set({ dw: !s.dw })),
      sw('ad', '12.2 Arc Discharge', 'Stormbringer: Tempest resets Lava Lash; a buffed Lava Lash hits harder and casts Stormstrike.', s.ad, () => this.set({ ad: !s.ad })),
    ];
    const tierStyle = this.tierStyle();
    const tierCard = Object.assign(sw('tier', '12.2 tier set', 'Season 3 pieces in place of your Season 2 set: 2pc keeps Season 2 2pc, 4pc replaces it.', s.tier > 0, () => this.set({ tier: s.tier ? 0 : (s.tierPc || 4) })), {
      state: !ptr ? '12.2 data only' : s.tier === 4 ? 'On: Season 3 4pc, Season 2 set off' : s.tier === 2 ? 'On: Season 3 2pc + Season 2 2pc' : 'Off: your equipped set',
      pcs: [[2, '2pc'], [4, '4pc']].map(([n, label]) => { const on = s.tier === n && ptr; return { label, on, disabled: !ptr, style: on ? SEG_ON : SEG_OFF, pick: () => this.set({ tier: n, tierPc: n }) }; }) });
    // DRE what-if control: on picks a proc length (the Ascendance and Doom Winds a proc gives). The switch (V) replaces the
    // proc roll of a build that talents DRE, off = DRE's proc as SimC today; the box (X) still puts DRE in place of Ascendance.
    const dreStyle = this.dreStyle(), dreHere = this.dreOk(this.profile()), dreOn = ptr && dreHere ? s.dre || 0 : 0, dreSw = dreStyle === 'switch';
    const dreDurList = (cur, enabled, pick, look) => DRE_DURS.map((d) => { const on = cur === d && enabled; return { label: d + ' s', on, disabled: !enabled, style: look(on, !enabled), pick: () => pick(d) }; });
    const dreCtl = Object.assign(sw('dre', 'Deeply Rooted Elements proc', dreSw ? "Replaces Deeply Rooted Elements' proc roll: each spender raises the chance until it procs." : 'In place of Ascendance: each spender raises the proc chance until it procs.', !!dreOn, () => this.set({ dre: s.dre ? 0 : s.dreDur || 6 })), {
      on: !!dreOn, disabled: !ptr || !dreHere, pill: PILL(!!dreOn, !ptr || !dreHere), knob: KNOB(!!dreOn, !ptr || !dreHere), durLabel: 'Ascendance and Doom Winds',
      badge: 'font-size: 11px; font-weight: 600; letter-spacing: 0.06em; padding: 1px 6px; white-space: nowrap; border: 1px solid #8A6D2B; color: #E8C46A',
      state: !ptr ? '12.2 data only' : !dreHere ? (dreSw ? 'Builds with Deeply Rooted Elements only' : 'Stormbringer ST and AoE builds only')
        : dreOn ? (dreSw ? 'On: rising chance, ' : 'On: Deeply Rooted Elements, ') + dreOn + ' s' : dreSw ? "Off: DRE's proc as SimC today" : 'Off: Ascendance, as SimC today',
      stateStyle: 'font-size: 13px; color: ' + (dreOn ? '#E8C46A' : '#7B8CA5'),
      // Its own full row under the 12.2 switches: at the page's width a third column is too narrow for its title and chips.
      card: 'grid-column: 1 / -1; display: flex; flex-direction: column; gap: 8px; padding: 14px; text-align: left; color: inherit; background: ' + (dreOn ? '#211E17' : '#172133') + '; border: 1px solid ' + (dreOn ? '#B08A3E' : '#2D3D5C'),
      durs: dreDurList(dreOn, ptr && dreHere, (d) => this.set({ dre: d, dreDur: d }), (on, off) => (on ? SEG_ON : SEG_OFF) + '; white-space: nowrap' + (off ? '; color: #56657F' : '')) });
    const tierSeg = TIER_PICKS.map(([n, label]) => ({ label, on: s.tier === n && ptr, disabled: !ptr, style: s.tier === n && ptr ? SEG_ON : SEG_OFF, pick: () => this.set({ tier: n }) }));
    const tabs = [['quick', 'Quick Sim'], ['compare', 'Compare'], ['advanced', 'Advanced']].map(([id, label]) => {
      const on = mode === id;
      return { label, on, style: 'padding: 8px 18px; font-weight: 600; ' + (on ? 'background: #1A3253; border: 1px solid #3FC9F2; border-bottom: none; color: #E6EDF8' : 'background: #172133; border: 1px solid #2D3D5C; border-bottom: none; color: #A9B8CD'),
        pick: () => { clearInterval(this.timer); this.set({ mode: id, screen: 'setup' }); } };
    });
    const builds = this.builds();
    const buildLabel = (id) => (builds.find((b) => b.id === id) || builds[0]).label;
    // Build picker (boards buildCards*, buildList*): Quick picks one build and one set version, Compare several.
    const buildStyle = this.buildStyle(), curB = buildOf(this.profile()), curVer = this.buildVer();
    const verDps = (b, v) => (b && b.v[v] && b.v[v]['t' + s.targets] ? fmt(b.v[v]['t' + s.targets]) : '-');
    const inCmp = (id, v) => this.actors().findIndex((a) => a.build === id && (a.tier || 0) === v);
    const toggleActor = (id, v) => { const list = this.actors().slice(), k = inCmp(id, v); if (k >= 0) { if (list.length > 1) list.splice(k, 1); } else list.push(DRE_BUILDS[id] && this.dreOk(id) ? actorFor(id, v, dreStyle === 'card' ? s.dre || 0 : s.dreDur || 6) : actorFor(id, v)); this.set({ actors: list }); };
    // Picking a DRE card turns its rising chance on, the way a build card sets the page around it.
    const pickBuild = (id, v) => { const b = buildOf(id); this.set(Object.assign({ profile: id, ver: v, picked: true, targets: b && b.targets ? b.targets : s.targets }, DRE_BUILDS[id] && this.dreOk(id) && this.profile() !== id ? { dre: s.dreDur || 6 } : {})); };
    // The DRE card's version chips show the runs for its current proc rule (board W keeps its own card).
    const dreB = dreStyle === 'card' && D.build ? Object.assign({}, D.build, { v: { 0: {}, 4: {} } }) : null;
    if (dreB) for (const v of [0, 4]) for (const t of [1, 6]) { const r = QD(qkey({ build: 'sb_dre', dw: true, ad: true, tier: v, dre: s.dre || 0 }, t)); if (r) dreB.v[v]['t' + t] = r.dps; }
    const cardList = dreB ? B.filter((b) => !DRE_BUILDS[b.id]).concat([dreB]) : dreStyle === 'switch' ? B : B.filter((b) => !DRE_BUILDS[b.id]);
    const buildCards = cardList.map((b) => {
      const on = mode !== 'compare' && this.profile() === b.id, best = bestVer(b, s.targets);
      return { label: b.label, group: b.group, change: b.change, on,
        groupStyle: 'font-size: 12px; white-space: nowrap; color: ' + (b.group === '12.2 build' ? '#3FC9F2' : b.group === 'What-if' ? '#E8C46A' : '#7B8CA5'),
        tags: [b.tree, b.focus === 'AoE' ? 'AoE' : b.focus === 'ST' ? 'Single target' : 'SimC rotation'].map((label) => ({ label })),
        pick: () => (mode === 'compare' ? toggleActor(b.id, best) : pickBuild(b.id, null)),
        card: 'display: flex; flex-direction: column; gap: 8px; padding: 12px; text-align: left; background: ' + (on ? '#172B47' : '#172133') + '; border: 1px solid ' + (on ? '#5B9DF0' : '#2D3D5C'),
        showDre: b === dreB, dre: b === dreB ? (() => {
          const on = ptr && !!s.dre, here = this.profile() === 'sb_dre' || mode === 'compare';
          return { title: 'Rising proc chance', on, disabled: !ptr, pill: PILL(on, !ptr), knob: KNOB(on, !ptr),
            toggle: () => this.set(Object.assign({ dre: s.dre ? 0 : s.dreDur || 6 }, here ? {} : { profile: 'sb_dre', ver: curVer === 4 ? 4 : 0, picked: true, targets: 1 })),
            durs: dreDurList(s.dre || 0, ptr, (d) => this.set(Object.assign({ dre: d, dreDur: d }, here ? {} : { profile: 'sb_dre', ver: curVer === 4 ? 4 : 0, picked: true, targets: 1 })), MINI),
            state: !ptr ? '12.2 data only' : s.dre ? 'Ascendance ' + s.dre + ' s' : "Off: today's proc chance", stateStyle: 'font-size: 13px; color: ' + (s.dre ? '#E8C46A' : '#7B8CA5') };
        })() : { title: '', on: false, disabled: true, pill: '', knob: '', toggle: () => {}, durs: [], state: '', stateStyle: '' },
        versions: VERSIONS.filter(([v]) => b !== dreB || v !== 2).map(([v]) => {
          const k = mode === 'compare' ? inCmp(b.id, v) : -1, sel = mode === 'compare' ? k >= 0 : on && curVer === v;
          return { label: (k >= 0 ? String.fromCharCode(65 + k) + '  ' : '') + VSHORT[v], dps: verDps(b, v), on: sel, best: v === best ? 'best' : '',
            style: 'display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 5px 10px; min-height: 44px; background: ' + (sel ? '#1A3253' : '#1A2539') + '; border: 1px solid ' + (sel ? '#5B9DF0' : '#2D3D5C') + '; color: ' + (sel ? '#E6EDF8' : '#A9B8CD'),
            dpsStyle: 'font-size: 12px; color: ' + (v === best ? '#6FCB7F' : '#7B8CA5'),
            pick: () => (mode === 'compare' ? toggleActor(b.id, v) : pickBuild(b.id, v)) };
        }) };
    });
    const buildSelOptions = cardList.map((b) => ({ id: b.id, label: (b.group === '12.2 build' ? '12.2 build: ' : b.group === 'What-if' ? 'What-if: ' : 'SimC default: ') + b.label }));
    const verOptions = VERSIONS.map(([v, label]) => ({ id: String(v), label }));
    const actors = this.actors().map((a, i) => ({
      showTalents: !buildStyle || a.src !== 'build', buildSel: buildStyle === 'list' && a.src === 'build', showBuildText: buildStyle === 'cards' && a.src === 'build',
      buildText: (buildOf(a.build) ? buildOf(a.build).label : a.build) + ', ' + VSHORT[a.tier || 0] + (this.dreActor(a) ? dreName(a.build, a.dre) : ''),
      buildValue: a.build, verValue: String(a.tier || 0),
      pickB: (ev) => { const list = this.actors().slice(), id = ev && ev.target ? ev.target.value : a.build; list[i] = Object.assign({}, a, { build: id, name: actorFor(id, a.tier || 0).name }); this.set({ actors: list }); },
      pickVer: (ev) => { const list = this.actors().slice(), v = ev && ev.target ? Number(ev.target.value) : a.tier || 0; list[i] = Object.assign({}, a, { tier: v, name: actorFor(a.build, v).name }); this.set({ actors: list }); },
      letter: String.fromCharCode(65 + i), build: a.build, locked: i < 1, name: a.name || '',
      rename: (ev) => { const list = this.actors().slice(); list[i] = Object.assign({}, a, { name: ev && ev.target ? ev.target.value : a.name }); this.set({ actors: list }); },
      pickBuild: (ev) => { const list = this.actors().slice(); list[i] = Object.assign({}, a, { build: ev && ev.target ? ev.target.value : a.build }); this.set({ actors: list }); },
      remove: () => { const list = this.actors().slice(); list.splice(i, 1); this.set({ actors: list }); },
      switches: [['dw', 'Doom Winds proc'], ['ad', 'Arc Discharge'], ...(tierStyle === 'switch' && a.src !== 'build' ? [['tier', 'Tier set']] : []),
        ...(this.dreActor(a) ? [['dre', dreStyle === 'box' ? 'DRE what-if' : 'Rising chance']] : [])].map(([key, label]) => {
        const on = (key === 'tier' ? a.tier > 0 : !!a[key]) && ptr;
        if (key === 'dre') return { label, on, disabled: !ptr, pill: PILL(on, !ptr), knob: KNOB(on, !ptr),
          style: 'display: flex; align-items: center; gap: 8px; background: none; border: none; color: ' + (on ? '#E8C46A' : '#7B8CA5') + '; padding: 2px 0; font-size: 14px',
          toggle: () => this.setActorDre(i, a.dre ? 0 : a.dreDur || 6) };
        return { label, on, disabled: !ptr,
          style: 'display: flex; align-items: center; gap: 8px; background: none; border: none; color: ' + (on ? '#E6EDF8' : '#7B8CA5') + '; padding: 2px 0; font-size: 14px',
          pill: PILL(on, !ptr), knob: KNOB(on, !ptr),
          toggle: () => { const list = this.actors().slice(); list[i] = Object.assign({}, a, key === 'tier' ? { tier: a.tier ? 0 : (a.tierPc || 4) } : { [key]: !a[key] }); this.set({ actors: list }); } };
      }),
      // A build actor's set is its version (chips); other actors keep the per-actor tier switch.
      showPcs: tierStyle === 'switch' && a.src !== 'build',
      pcs: [[2, '2pc'], [4, '4pc']].map(([n, label]) => { const on = a.tier === n && ptr; return { label, on, disabled: !ptr, style: MINI(on, !ptr),
        pick: () => { const list = this.actors().slice(); list[i] = Object.assign({}, a, { tier: n, tierPc: n }); this.set({ actors: list }); } }; }),
      showDreDur: this.dreActor(a) && !!a.dre && ptr,
      dreDurs: dreDurList(a.dre || 0, ptr, (d) => this.setActorDre(i, d), MINI),
      tierPick: tierStyle === 'choice', tierValue: String(a.tier || 0),
      pickTier: (ev) => { const list = this.actors().slice(); list[i] = Object.assign({}, a, { tier: ev && ev.target ? Number(ev.target.value) : a.tier || 0 }); this.set({ actors: list }); },
    }));
    // Quick result
    const qk = (ran.data === 'ptr' ? 'ptr' : 'live') + '_' + ran.profile + '_t' + ran.targets + '_dw' + (ran.dw && ran.data === 'ptr' ? 1 : 0) + '_ad' + (ran.ad && ran.data === 'ptr' ? 1 : 0) + (ran.tier && ran.data === 'ptr' ? '_s3' + ran.tier : '') + (ran.data === 'ptr' ? dreSuf(ran.profile, ran.dre) : '');
    const qr = this.quickResult(qk, ran);
    const onChips = [];
    if (ran.data === 'ptr' && ran.dw) onChips.push('12.2 Doom Winds proc: on');
    if (ran.data === 'ptr' && ran.ad) onChips.push('12.2 Arc Discharge: on');
    if (ran.data === 'ptr' && ran.tier) onChips.push('12.2 tier set: ' + TIER_CHIP[ran.tier]);
    const dreChip = (id, dre) => (dreStyle === 'box' && !DRE_BUILDS[id] ? (dre ? 'What-if: DRE in place of Ascendance, ' + dre + ' s' : '')
      : dre ? 'What-if: rising DRE proc, ' + dre + ' s' : DRE_BUILDS[id] ? "Today's DRE proc chance" : '');
    if (ran.data === 'ptr' && dreChip(ran.profile, ran.dre)) onChips.push(dreChip(ran.profile, ran.dre));
    if (buildStyle && buildOf(ran.profile)) onChips.unshift(buildOf(ran.profile).label + ', ' + VSHORT[ran.tier || 0]);
    const chipStyle = 'font-size: 13px; padding: 3px 10px; border: 1px solid #3E6E9A; background: #172B47; color: #E6EDF8';
    const q = qr ? { dps: fmt(qr.dps), err: fmt(qr.err), chips: (onChips.length ? onChips : ['No experimental changes: SimC today']).map((label) => ({ label, style: onChips.length ? chipStyle : chipStyle.replace('#3E6E9A', '#2D3D5C').replace('#172B47', '#121A28') })),
      abilities: qr.abilities.map(([name, dps, id]) => { const icon = iconUrl(I.spell[id]); return { name, dps: fmt(dps), w: (100 * dps / qr.abilities[0][1]).toFixed(1), icon, noIcon: !icon, hover: (ev) => this.set({ tip: Object.assign({ sid: id, title: name, sub: fmt(dps) + ' DPS in this sim', icon }, tipPos(ev)) }) }; }) } : { dps: '-', err: '-', chips: [], abilities: [] };
    // Compare result: one actor per variant, highest DPS first, % (or DPS) against A.
    const cr = this.compareResult(ran);
    const simmedSet = !!cr && this.compareMatches(ran);
    let cmpRows = [], top ={ dps: '-', letter: '', name: '', chips: [], who: '', ilvl: '' };
    if (cr) {
      const base = cr.actors[0].dps;
      const rows = ran.actors.map((a, i) => ({ a, i, r: simmedSet ? cr.actors[i] : null }));
      const shown = rows.filter((x) => x.r);
      const top1 = Math.max(...shown.map((x) => x.r.dps));
      cmpRows = rows.sort((p, q) => (q.r ? q.r.dps : -1) - (p.r ? p.r.dps : -1)).map(({ a, i, r }) => {
        const d = r ? r.dps - base : 0;
        const pct = !r ? '' : i === 0 ? 'base' : s.rel ? (d >= 0 ? '+' : '') + (100 * d / base).toFixed(1) + '%' : (d >= 0 ? '+' : '-') + fmt(Math.abs(d));
        return { letter: String.fromCharCode(65 + i), name: a.name || 'Actor ' + String.fromCharCode(65 + i), dps: r ? fmt(r.dps) : 'not simmed in this mockup', pct,
          pctColor: !r || i === 0 ? '#7B8CA5' : d >= 0 ? '#6FCB7F' : '#F08A7E',
          bar: r ? 'height: 100%; width: ' + (100 * r.dps / top1).toFixed(1) + '%; background: ' + (i === 0 ? '#5C6F91' : r.dps === top1 ? '#3FC9F2' : '#5B9DF0') : 'display: none' };
      });
      const best = rows.find((x) => x.r);
      if (best) {
        const ba = best.a;
        // A card actor's build is its own (not in the talent list); its default name already says build and set.
        // An Advanced actor is whatever its input says, so its name is all there is.
        const bl = ba.src === 'adv' ? ba.name : ba.src === 'build' && buildOf(ba.build) ? buildOf(ba.build).label + ', ' + VSHORT[ba.tier || 0] : buildLabel(ba.build);
        top = { dps: fmt(best.r.dps), letter: String.fromCharCode(65 + best.i), name: ba.name || 'Actor', who: cr.level + ' ' + cr.race + ' Enhancement Shaman', ilvl: (P.char.sb || {}).ilvl || '',
          chips: [ran.data === 'ptr' && ba.dw && '12.2 Doom Winds proc', ran.data === 'ptr' && ba.ad && '12.2 Arc Discharge', ran.data === 'ptr' && ba.tier && TIER_CHIP[ba.tier], ran.data === 'ptr' && (ba.src === 'adv' || this.dreActor(ba)) && dreChip(ba.build, ba.dre), bl !== ba.name && bl].filter(Boolean).map((label) => ({ label })) };
      }
    }
    // Talent tree
    const tr = this.tree(), taken = tr.taken, sub = heroSubOf(taken);
    const panels = screen === 'tree' ? this.panels(taken) : [];
    const ok = legal(taken), full = ['c', 's', 'h'].every((t) => spent(taken, t, sub) === CAPS[t]);
    const fnode = s.focus && BY_ID[s.focus];
    const focusText = s.msg || (fnode ? fnode.e.map((e) => e[0]).join(' / ') + ' · ' + ({ c: 'class', s: 'spec', h: 'hero', x: 'hero choice' })[fnode.t] + (fnode.req && fnode.t !== 'h' ? ' · needs ' + fnode.req + ' points above' : '') + ' · ' + (taken[fnode.id] ? taken[fnode.id].rank : 0) + '/' + maxRank(fnode, taken[fnode.id] ? taken[fnode.id].choice : 0) : 'Hover a talent for its tooltip. Click to add a point, right-click to remove one.');
    const startSeg = [['sb', 'Copy of Stormbringer'], ['totemic', 'Copy of Totemic'], ['blank', 'Blank']].map(([id, label]) => ({ label, on: tr.start === id, style: tr.start === id ? SEG_ON : SEG_OFF,
      pick: () => this.set({ tree: { taken: id === 'blank' ? blankTaken(heroSubOf(taken) || 55) : cloneTaken(T.builds[id]), start: id, name: id === 'blank' ? 'New build' : label }, focus: null, msg: '' }) }));
    const heroSeg = SEL ? SEL.e.map((e, i) => ({ label: (T.heroNames || {})[e[2]] || e[0], on: sub === e[2], style: sub === e[2] ? SEG_ON : SEG_OFF,
      pick: () => { if (sub === e[2]) return; const nt = {}; for (const id in taken) { const n = BY_ID[id]; if (n && n.t === 'h' && !taken[id].granted) continue; nt[id] = Object.assign({}, taken[id]); } nt[SEL.id] = { rank: 1, choice: i, granted: false }; this.set({ tree: Object.assign({}, tr, { taken: nt }), msg: '' }); } })) : [];
    const lines = (P.text || {})[this.profile()] || [];
    const meta = (r) => [r.data === 'ptr' ? '12.2 PTR data' : 'Live data', 'Patchwerk 5 min', r.targets + (r.targets === 1 ? ' target' : ' targets'), '10,000 iterations', 'simc arc-dw-rise ' + (T.commit || '')].join(' · ');
    return {
      importReadOnly: true, importEdit: () => {}, editorEditable: false, editorStatic: true, editorText: '', editorEdit: () => {},
      fightStatic: true, fightPick: false, fight: 'Patchwerk', pickFight: () => {}, iterSeg: [], runDisabled: false, progressSub: '10,000 iterations, all CPU cores',
      sourceHref: '#source', discordHref: '#discord', engineHref: '#source',
      openReport: () => {}, hasReport: true, share: () => {}, shareLabel: 'Copy share link', copyInput: () => {}, copyLabel: 'Copy SimC input', pasteTalents: '', pasteTalentsEdit: () => {}, copyTreeString: () => {},
      tip: (() => {
        const t = s.tip;
        if (!t) return { show: false, style: '', title: '', sub: '', icon: '', meta: [], body: '' };
        const d = tipOf(t.sid);
        return { show: true, title: t.title || (d && d.n) || '', sub: t.sub || '', icon: t.icon || '', meta: ((d && d.m) || []).map((text) => ({ text })),
          body: (d && d.d) || 'No description in the game data.',
          style: 'position: fixed; z-index: 50; left: ' + t.x + 'px; top: ' + t.y + 'px; width: 330px; box-sizing: border-box; padding: 10px 12px; display: flex; flex-direction: column; gap: 3px; background: #0C1320; border: 1px solid #3E6E9A; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5); pointer-events: none' };
      })(),
      unhover: () => this.set({ tip: null }),
      tabs, showBack: screen === 'result' || screen === 'tree', back: () => { clearInterval(this.timer); this.set({ screen: 'setup', focus: null, msg: '' }); },
      backLabel: screen === 'tree' ? 'Back to Compare' : 'Edit and rerun',
      showChar: screen === 'setup' && mode !== 'advanced', showEditor: screen === 'setup' && mode === 'advanced', showActors: screen === 'setup' && mode === 'compare',
      showSetup: screen === 'setup', showToggles: mode !== 'compare', cardsLook: variant !== 'quickStrip', stripLook: variant === 'quickStrip',
      stripHint: ptr ? 'On = as on the 12.2 PTR. Off = as SimC today. Hover a switch for what it changes.' : 'Both changes are 12.2: pick 12.2 PTR data to use them.',
      importText: lines.slice(0, 10).join('\n') + '\n...', char: ch, profSeg: this.seg([['sb', 'Stormbringer'], ['totemic', 'Totemic']], 'profile'),
      editorLines: lines.map((t, i) => ({ n: i + 1, text: t || ' ' })),
      switches, actors, buildOptions: builds.map((b) => ({ id: b.id, label: b.label })),
      tierChoice: tierStyle === 'choice' && mode !== 'compare', tierSeg, tierNote: ptr ? 'Season 3 2pc keeps your Season 2 2pc; Season 3 4pc replaces the Season 2 set.' : '12.2 data only',
      showTierCard: tierStyle === 'switch' && mode !== 'compare', tierCard,
      showDreSwitch: dreStyle === 'switch' && mode !== 'compare', showDreBox: dreStyle === 'box' && mode !== 'compare', dreCtl,
      tierOptions: TIER_PICKS.map(([n, label]) => ({ id: String(n), label })),
      showBuildCards: buildStyle === 'cards' && screen === 'setup' && mode !== 'advanced', buildCards,
      // The 12.2 BUILDS box folds to its header (Arc, Dec 10: open by default, the user can collapse it); folded, the
      // header still says what is picked.
      // a string: the template drops an attribute whose value is false
      buildsOpen: s.buildsOpen !== false, buildsExpanded: String(s.buildsOpen !== false), buildsChevron: s.buildsOpen !== false ? '▾' : '▸', toggleBuilds: () => this.set({ buildsOpen: s.buildsOpen === false }),
      buildsHead: 'display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 14px; background: #1A2539; border: none; text-align: left; border-bottom: ' + (s.buildsOpen !== false ? '1px solid #2D3D5C' : 'none'),
      buildsPick: s.buildsOpen !== false ? '' : mode === 'compare' ? this.actors().map((a, i) => String.fromCharCode(65 + i) + ' ' + a.name).join(' · ') : (curB ? curB.label + ', ' + VSHORT[curVer] : ''),
      buildCardsTitle: mode === 'compare' ? '12.2 BUILDS: PICK SEVERAL VERSIONS TO COMPARE' : '12.2 BUILDS',
      showDefaults: !buildStyle, showBuildSelect: buildStyle === 'list' && mode !== 'compare',
      buildSelOptions, verOptions, buildValue: this.profile(), pickBuildSel: (ev) => pickBuild(ev && ev.target ? ev.target.value : this.profile(), null),
      versionSeg: VERSIONS.map(([v, label]) => ({ label: label + '  ' + verDps(curB, v), on: curVer === v, style: curVer === v ? SEG_ON : SEG_OFF, pick: () => this.set({ profile: this.profile(), ver: v, picked: true }) })),
      buildSummary: curB ? curB.change + ' · best here: ' + VSHORT[bestVer(curB, s.targets)] + ' at ' + s.targets + (s.targets === 1 ? ' target' : ' targets') : '',
      showPairs: !!buildStyle && mode === 'compare' && screen === 'setup',
      pairLabel: this.addChips() ? 'Add a build:' : 'Quick pairs:',
      // Add a build: its best set at the target count, a DRE build with its rising chance on; the actors already there stay.
      pairChips: this.addChips() ? cardList.map((b) => ({ label: b.label,
        pick: () => this.set({ actors: this.actors().concat([actorFor(b.id, bestVer(b, s.targets), DRE_BUILDS[b.id] && this.dreOk(b.id) ? s.dreDur || 6 : undefined)]) }) }))
        : (dreStyle ? [['Ascendance vs DRE', this.dreActors().map((a) => [a.build, a.tier, a.dre])]] : []).concat(PAIRS)
          .map(([label, list]) => ({ label, pick: () => this.set({ actors: list.map(([id, v, dre]) => actorFor(id, v, dre)) }) })),
      addActor: () => this.set({ actors: this.actors().concat([buildStyle ? actorFor('sb', 0) : { build: 'sb', dw: true, ad: true, tier: 0, name: 'Actor ' + String.fromCharCode(65 + this.actors().length) }]) }),
      buildRows: builds.map((b) => ({ label: b.label, string: b.taken ? encode(b.taken) : '', rename: (ev) => this.set({ names: Object.assign({}, s.names, { [b.id]: ev && ev.target ? ev.target.value : b.label }) }), copy: () => this.set({ screen: 'tree', tree: { taken: cloneTaken(b.taken), start: b.id, name: 'Copy of ' + b.label }, focus: null, msg: '' }) })),
      newBuild: () => this.set({ screen: 'tree', tree: { taken: blankTaken(55), start: 'blank', name: 'New build' }, focus: null, msg: '' }),
      dataSeg: this.seg([['live', 'Live 12.1.7'], ['ptr', '12.2 PTR']], 'data'), tgtSeg: this.seg([[1, '1 target'], [6, '6 targets']], 'targets'),
      simLine: '',
      runLabel: mode === 'compare' ? 'Run Compare' : mode === 'advanced' ? 'Run Advanced Sim' : 'Run Quick Sim', run: () => this.run(),
      isRunning: screen === 'running', pct: s.pct, progressText: ran.mode === 'compare' ? 'Simming ' + ran.actors.length + ' actors' : 'Simming your character',
      // An Advanced input with several actors (ran.multi, set by the page) shows Compare's bars, one row per actor.
      isQuickResult: screen === 'result' && ran.mode !== 'compare' && !ran.multi, isCompareResult: screen === 'result' && (ran.mode === 'compare' || !!ran.multi),
      cmpTitle: ran.multi ? 'ADVANCED SIM' : 'COMPARE',
      resTabs: [['summary', 'Summary'], ['timeline', 'Timeline']].map(([id, label]) => ({ label, on: s.resTab === id, style: 'background: none; border: none; border-bottom: 2px solid ' + (s.resTab === id ? '#3FC9F2; color: #E6EDF8' : 'transparent; color: #A9B8CD') + '; padding: 10px 2px 8px; font-weight: 600', pick: () => this.set({ resTab: id, tip: null }) })),
      summaryBox: s.resTab === 'timeline' ? 'display: none' : 'padding: 16px; display: flex; flex-wrap: wrap; gap: 20px', tlQuickBox: s.resTab === 'timeline' ? '' : 'display: none',
      cmpTabs: [['results', 'Results'], ['timeline', 'Timeline']].map(([id, label]) => ({ label, on: s.cmpTab === id, style: 'background: none; border: none; border-bottom: 2px solid ' + (s.cmpTab === id ? '#3FC9F2; color: #E6EDF8' : 'transparent; color: #A9B8CD') + '; padding: 10px 2px 8px; font-weight: 600', pick: () => this.set({ cmpTab: id, tip: null }) })),
      cmpResultsBox: s.cmpTab === 'timeline' ? 'display: none' : 'display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start', tlCompareBox: s.cmpTab === 'timeline' ? '' : 'display: none',
      resultKind: ran.mode === 'advanced' ? 'ADVANCED SIM RESULT' : 'QUICK SIM RESULT', resultMeta: meta(ran), q,
      details: [['Game data', ran.data === 'ptr' ? '12.2 PTR' : 'Live 12.1.7'], ['Fight style', 'Patchwerk'], ['Fight length', '5 min, varies 20%'], ['Targets', String(ran.targets)], ['Iterations', '10,000'], ['Engine', 'simc arc-dw-rise ' + (T.commit || '')]].map(([k, v]) => ({ k, v })),
      cmpRows, top, rel: s.rel, toggleRel: () => this.set({ rel: !s.rel }), relMark: s.rel ? 'x' : '',
      relBox: 'width: 18px; height: 18px; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; border: 1px solid ' + (s.rel ? '#E6EDF8' : '#3A4C6E') + '; color: #E6EDF8',
      logs: ((cr && cr.logs) || []).map((text) => ({ text })),
      fightLine: '5 minutes · ' + (ran.targets === 1 ? '1 boss target' : ran.targets + ' targets'),
      cmpDetails: cr ? [['Sim run', 'just now'], ['Margin of error', '~' + fmt(1.96 * cr.actors[0].err) + ' DPS (' + (196 * cr.actors[0].err / cr.actors[0].dps).toFixed(2) + '%)'], ['Iterations', fmt(cr.iterations)],
        ['Processing time', Math.floor(cr.seconds / 60) + ':' + String(Math.round(cr.seconds % 60)).padStart(2, '0')], ['Game data', ran.data === 'ptr' ? '12.2 PTR' : 'Live 12.1.7'], ['Engine', 'simc arc-dw-rise ' + (T.commit || '')]].map(([k, v]) => ({ k, v })) : [],
      isTree: screen === 'tree', panels, startSeg, heroSeg, treeString: encode(taken), focusText,
      focusStyle: 'font-size: 14px; color: ' + (s.msg ? '#E8C46A' : '#A9B8CD'),
      treeTotals: 'Class ' + spent(taken, 'c', sub) + ' / 34 · Enhancement ' + spent(taken, 's', sub) + ' / 34 · Hero ' + spent(taken, 'h', sub) + ' / 13' + (ok ? '' : ' · not legal'),
      saveLabel: full ? 'Save as a talent build' : 'Spend every point to save', saveDisabled: !full || !ok,
      saveStyle: 'padding: 6px 14px; font-weight: 600; ' + (full && ok ? 'background: #2F6FB8; border: 1px solid #5B9DF0; color: #FFFFFF' : 'background: #1A2539; border: 1px solid #2D3D5C; color: #7B8CA5'),
      saveBuild: () => { const id = 'custom' + s.custom.length; this.set({ custom: s.custom.concat([{ id, label: tr.name || 'New build', taken: cloneTaken(taken) }]), screen: 'setup', mode: 'compare', focus: null, msg: '' }); },
      treeName: tr.name || '', renameTree: (ev) => this.set({ tree: Object.assign({}, tr, { name: ev && ev.target ? ev.target.value : tr.name }) }),
    };
  }
}

  return { Component, encode, legal, spent, CAPS, heroSubOf, blankTaken, cloneTaken, maxRank, BY_ID, PARENTS, SEL, DEFAULT_ACTORS,
    BUILD_ACTORS, actorFor, buildOf, bestVer, topST };
};
