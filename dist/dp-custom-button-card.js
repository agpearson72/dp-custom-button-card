/**
 * DP Custom Button Card
 * A high-fidelity, advanced Home Assistant Lovelace card converted from custom:button-card templates.
 * Supports glow filters, complex light color maps (including Twinkly blends), climate variants, fireplace flame animation, fan speed spin, and dynamic CSS rain animations.
 * v2.2.0
 */

// ---------------------------------------------------------------------------
// Template cache (module-level, shared across all card instances)
// ---------------------------------------------------------------------------
const _templateFnCache = new Map();
const _TEMPLATE_CACHE_MAX = 500;

class DPCustomButtonCard extends HTMLElement {

  // =========================================================================
  // Lifecycle
  // =========================================================================

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._listenersAttached = false;
    this._rainDrops = null;
    this._rendered = false;
  }

  connectedCallback() {
    if (this._listenersAttached) return;
    this._listenersAttached = true;

    // Event delegation on shadow root — survives innerHTML replacement
    this.shadowRoot.addEventListener('click', (e) => {
      if (e.target.closest('#button-surface')) this._handleTap();
    });
    this.shadowRoot.addEventListener('contextmenu', (e) => {
      if (e.target.closest('#button-surface')) {
        e.preventDefault();
        this._handleAction('hold');
      }
    });
    // Keyboard activation
    this.shadowRoot.addEventListener('keydown', (e) => {
      const surface = e.target.closest('#button-surface');
      if (!surface) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._handleTap();
      }
    });
  }

  disconnectedCallback() {
    clearTimeout(this._unlockTimeout);
  }

  setConfig(config) {
    if (!config || typeof config !== 'object') {
      throw new Error('dp-custom-button-card: invalid or missing configuration');
    }

    // Invalidate compiled templates so edited [[[ ]]] bodies recompile
    DPCustomButtonCard.invalidateTemplates();

    // 'card_type' (not 'type') — 'type' is reserved by Lovelace for element registration.
    const cardType = config.card_type || 'standard';

    if (cardType !== 'standard' && !config.entity && !config.weather_condition_entity) {
      throw new Error("You must define an entity.");
    }

    if (this._locked === undefined) {
      this._locked = !!(config.lock && config.lock.enabled);
    }

    this._config = {
      card_type: 'standard',
      aspect_ratio: '1/1',
      size: '28px',
      ...config,
      variables: {
        accent: 'var(--accent-color)',
        picture: null,
        subtitle: '',
        badge: '',
        show_state_dot: false,
        icon_name: null,
        icon_on: null,
        icon_off: null,
        icon_align: 'center',
        glow_for_non_lights: true,
        glow_non_light_color: 'var(--accent-color)',
        glow_non_light_opacity: 0.35,
        glow_active_states: 'on,open,opening,closing,playing,heating,cooling',
        glow_origin_x: 50,
        glow_origin_y: 88,
        glow_radius_x: 120,
        glow_radius_y: 90,
        glow_falloff: 65,
        twinkly_members: [],
        twinkly_multi_mode: 'blend',
        icon_color_matches_light: true,
        show_gloss: false,
        // Weather defaults
        weather_icon: '',
        weather_condition_entity: '',
        weather_precip_entity: '',
        weather_fallback_icon: 'mdi:weather-partly-cloudy',
        weather_use_daynight: true,
        weather_rain_enabled: false,
        weather_rain_entity: '',
        weather_rain_color: '#4fc3f7',
        weather_puddle_height: 6,
        weather_rain_drops: 16,
        weather_rain_speed: 1.2,
        weather_disable_base_glow: true,
        // Font sizing parameters
        icon_size_css: 'clamp(18px, 5.5vw, 26px)',
        name_font_css: '14px',
        state_font_css: '12px',
        temp_font_css: 'clamp(20px, 7.0vw, 38px)',
        set_font_css: 'clamp(10px, 2.8vw, 14px)',
        sub_font_css: 'clamp(10px, 2.4vw, 13px)',
        label_font_css: '11px',
        // Climate defaults
        ambient_sensor: null,
        show_setpoint: true,
        show_humidity: false,
        show_mode: false,
        heat_color: '#ff7a3d',
        cool_color: '#3b82f6',
        auto_color: '#a855f7',
        fan_color: '#22c55e',
        dry_color: '#f59e0b',
        idle_color: 'rgba(255,255,255,0.06)',
        off_color: 'rgba(255,255,255,0.04)',
        unavailable_color: '#777',
        bg_tint_alpha: 0.18,
        // Fireplace defaults
        fireplace_attr: null,
        fireplace_high_states: ['high', 'hi', 'max', 'on_high', 'on hi', 3],
        fireplace_low_states: ['low', 'lo', 'min', 'on_low', 'on low', 2],
        fireplace_noheat_states: ['on', 1],
        fireplace_high_color: '#ff3b3b',
        fireplace_low_color: '#ff3b3b',
        fireplace_noheat_color: '#ff9900',
        fireplace_full_glow: true,
        fireplace_glow_alpha: 0.26,
        flame_enabled: true,
        flame_speed: '2.8s',
        flame_flicker_speed: '1.3s',
        flame_move_y_min: '0%',
        flame_move_y_max: '-4%',
        flame_scale_min: 1,
        flame_scale_max: 0.95,
        flame_flicker_min: 0.92,
        flame_flicker_max: 1.08,
        // Fan defaults
        fan_control_entity: false,
        fan_on_color: 'rgb(34,197,94)',
        fan_off_color: 'var(--secondary-text-color)',
        fan_unavailable_color: 'rgb(255,0,0)',
        fan_speed_labels: { 33: 'Low', 66: 'Medium', 100: 'High' },
        fan_spin_low: '2.3s',
        fan_spin_med: '1.2s',
        fan_spin_high: '.5s',
        fan_low_threshold: 33,
        fan_med_threshold: 66,
        fan_value_attr: 'auto',
        fan_glow_color: '#22c55e',
        fan_glow_alpha: 0.3,
        ...(config.variables || {})
      },
      twinkly_effect_map: {
        carnival: '#ff7a3d',
        rainbowvortex: '#a855f7',
        rainbowpetri: '#ec4899',
        plasma: '#f472b6',
        '3d flag': '#60a5fa',
        'us bounce': '#ef4444',
        'usa flag': '#ef4444',
        'vertical flag': '#ef4444',
        'unicorn sun': '#f9a8d4',
        glow: '#ffd166',
        'bright twinkle': '#cfe8ff',
        ...(config.twinkly_effect_map || {})
      },
      twinkly_effect_palettes: {
        carnival: ['#ff4d4d', '#ffd166', '#32d17d', '#6aa8ff', '#a855f7'],
        rainbowvortex: ['#ff4d4d', '#ff9900', '#ffee55', '#32d17d', '#6aa8ff', '#7c3aed', '#ec4899'],
        rainbowpetri: ['#f472b6', '#ec4899', '#a855f7', '#6aa8ff'],
        plasma: ['#ff79c6', '#f472b6', '#e879f9'],
        '3d flag': ['#ef4444', '#ffffff', '#3b82f6'],
        'us bounce': ['#ef4444', '#ffffff', '#3b82f6'],
        'usa flag': ['#ef4444', '#ffffff', '#3b82f6'],
        'vertical flag': ['#ef4444', '#ffffff', '#3b82f6'],
        'unicorn sun': ['#f9a8d4', '#ffd7a0', '#cfe8ff'],
        glow: ['#ffd166', '#fff2cc'],
        'bright twinkle': ['#cfe8ff', '#ffffff'],
        ...(config.twinkly_effect_palettes || {})
      }
    };

    // Reset render state so the next hass update triggers a full re-render
    this._rendered = false;
    this._rainDrops = null;
  }

  set hass(hass) {
    this._hass = hass;
    const entityId = this._config?.entity;
    const entity = entityId ? hass.states[entityId] : null;

    // No-op guard: HA reuses state object references when a state is unchanged,
    // so reference equality is a valid "nothing changed" check for the primary entity.
    if (this._rendered && this._lastEntity === entity) return;

    if (entityId && !entity && this._config.card_type !== 'weather') {
      this.shadowRoot.innerHTML =
        `<ha-card style="color: red; padding: 16px;">Entity not found: ${DPCustomButtonCard._esc(entityId)}</ha-card>`;
      return;
    }

    this._lastEntity = entity;
    this._lastStates = hass.states;
    this._rendered = true;
    this.render(entity, hass.states, hass);
  }

  getCardSize() {
    const ratio = String(this._config?.aspect_ratio || '1/1');
    const parts = ratio.split('/').map(Number);
    if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
      return Math.max(1, Math.round((parts[1] / parts[0]) * 2));
    }
    return 2;
  }

  // =========================================================================
  // Template Engine
  // =========================================================================

  static invalidateTemplates() {
    _templateFnCache.clear();
  }

  static _compileTemplate(code) {
    // Evict oldest entry when at capacity (Map preserves insertion order)
    if (_templateFnCache.size >= _TEMPLATE_CACHE_MAX) {
      const oldest = _templateFnCache.keys().next().value;
      _templateFnCache.delete(oldest);
    }
    let fn;
    try {
      fn = new Function('entity', 'states', 'hass', 'variables', 'user', 'config', code);
    } catch (e) {
      console.error('DP Custom Button Card: template compile error', e, code);
      fn = () => undefined;
    }
    _templateFnCache.set(code, fn);
    return fn;
  }

  _resolveTemplates(value, ctx) {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.startsWith('[[[') && trimmed.endsWith(']]]')) {
        const code = trimmed.slice(3, -3);
        let fn = _templateFnCache.get(code);
        if (!fn) {
          fn = DPCustomButtonCard._compileTemplate(code);
        }
        try {
          return fn(ctx.entity, ctx.states, ctx.hass, ctx.variables, ctx.user, ctx.config);
        } catch (e) {
          console.error('DP Custom Button Card: template eval error', e, code);
          return undefined;
        }
      }
      return value;
    }
    if (Array.isArray(value)) return value.map((v) => this._resolveTemplates(v, ctx));
    if (value && typeof value === 'object') {
      const out = {};
      for (const k of Object.keys(value)) out[k] = this._resolveTemplates(value[k], ctx);
      return out;
    }
    return value;
  }

  // =========================================================================
  // Style / Escape Helpers
  // =========================================================================

  static _esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  _buildStyleAttr(entries) {
    if (!Array.isArray(entries)) return '';
    const parts = [];
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      for (const [k, val] of Object.entries(entry)) {
        if (val === null || val === undefined || val === '') continue;
        parts.push(`${k}:${val}`);
      }
    }
    return parts.length ? parts.join(';') + ';' : '';
  }

  // =========================================================================
  // Render Pipeline
  // =========================================================================

  render(entity, states, hass) {
    const rawConfig = this._config;
    const ctx = {
      entity,
      states,
      hass,
      variables: rawConfig.variables,
      user: hass && hass.user,
      config: rawConfig
    };
    const config = this._resolveTemplates(rawConfig, ctx);

    // Store resolved config for use in action handlers (templates in tap_action etc.)
    this._resolvedConfig = config;

    const lockEnabled = !!(config.lock && config.lock.enabled);
    const vars = config.variables || {};
    const styles = config.styles || {};
    const extraStyles = (typeof config.extra_styles === 'string') ? config.extra_styles : '';
    if (extraStyles) {
      console.warn('DP Custom Button Card: extra_styles is raw CSS and may allow data exfiltration via background-image URLs. Use with caution.');
    }

    const styleCard = this._buildStyleAttr(styles.card);
    const styleIcon = this._buildStyleAttr(styles.icon);
    const styleImgCell = this._buildStyleAttr(styles.img_cell);
    const styleEntityPicture = this._buildStyleAttr(styles.entity_picture);
    const styleName = this._buildStyleAttr(styles.name);
    const styleState = this._buildStyleAttr(styles.state);
    const styleLabel = this._buildStyleAttr(styles.label);
    const styleBadge = this._buildStyleAttr(styles.badge);

    const stateStr = entity ? entity.state : '';
    const active = entity && ['on', 'open', 'playing'].includes(stateStr);

    // --- Dynamic Target Attribute Sourcing (Twinkly Groups / Self) ---
    let targetAttrs = (entity && entity.attributes) ? entity.attributes : {};
    let fallbackList = [];
    if (Array.isArray(vars.twinkly_members) && vars.twinkly_members.length) {
      fallbackList = vars.twinkly_members;
    } else if (Array.isArray(targetAttrs.entity_id)) {
      fallbackList = targetAttrs.entity_id;
    } else if (entity && entity.entity_id) {
      fallbackList = [entity.entity_id];
    }
    for (let i = 0; i < fallbackList.length; i++) {
      const st = states[fallbackList[i]];
      if (st && st.state === 'on') {
        targetAttrs = st.attributes || {};
        break;
      }
    }

    // --- Determine Image Source ---
    const pictureDefault = (config.card_type === 'fan') ? false : true;
    const wantPicture = (config.show_entity_picture === undefined) ? pictureDefault : !!config.show_entity_picture;
    const resolvedPicture = wantPicture
      ? (config.entity_picture || vars.picture || targetAttrs.entity_picture || null)
      : null;

    // --- Fireplace / fan derived state ---
    const fireplace = (config.card_type === 'fireplace') ? this._computeFireplaceLevel(entity, targetAttrs, vars) : null;
    const fanInfo = (config.card_type === 'fan') ? this._computeFanSpeed(entity, vars) : null;

    // --- Compute derived values via sub-methods ---
    const icon = this._computeIcon(config, entity, targetAttrs, vars, states);
    const iconColor = this._computeIconColor(config, targetAttrs, vars, stateStr, active, fireplace);
    const subtitleText = this._computeSubtitle(config, entity, targetAttrs, vars, stateStr, fireplace, fanInfo);
    const { cardBackground, cardBorder } = this._computeCardBackground(config, targetAttrs, vars, stateStr, fireplace);

    // --- Box Shadow ---
    const boxShadow = active
      ? '12px 12px 24px rgba(0,0,0,0.35), -12px -12px 24px rgba(255,255,255,0.08), inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -8px 16px rgba(255,255,255,0.06)'
      : '8px 8px 16px rgba(0,0,0,0.28), -8px -8px 16px rgba(255,255,255,0.06), inset 0 -6px 12px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.35)';

    // --- Glow / Underglow / Rain ---
    const underGlowStyle = this._computeUnderGlow(targetAttrs, vars, config, active);
    const glowStyle = this._computeGlow(entity, targetAttrs, vars, config, stateStr);
    const weatherRainMarkup = (config.card_type === 'weather') ? this._getWeatherRain(vars, states) : '';

    // --- Flex alignment ---
    let flexAlignment = 'center';
    if (vars.icon_align === 'left') flexAlignment = 'flex-start';
    if (vars.icon_align === 'right') flexAlignment = 'flex-end';

    // --- Compose layout HTML ---
    const gridLayout = (config.card_type === 'climate')
      ? this._buildClimateLayout({ config, vars, styles, icon, targetAttrs, states, subtitleText,
          styleImgCell, styleIcon, styleBadge, styleName, styleLabel })
      : this._buildStandardLayout({ config, vars, icon, resolvedPicture, subtitleText, entity, fanInfo, fireplace,
          styleImgCell, styleIcon, styleEntityPicture, styleBadge, styleName, styleState, styleLabel });

    // --- Build stylesheet ---
    const stylesheet = this._buildStylesheet({
      config, vars, iconColor, active, cardBackground, cardBorder, boxShadow,
      underGlowStyle, glowStyle, extraStyles, lockEnabled, flexAlignment, weatherRainMarkup
    });

    // --- Fireplace animated flame layer ---
    const esc = DPCustomButtonCard._esc;
    const flameMarkup = (config.card_type === 'fireplace' && fireplace && vars.flame_enabled !== false)
      ? `<div class="flame-layer" style="--flame-color:${esc(fireplace.color)};--flame-speed:${esc(String(vars.flame_speed))};--flame-flicker-speed:${esc(String(vars.flame_flicker_speed))};--flame-y-min:${esc(String(vars.flame_move_y_min))};--flame-y-max:${esc(String(vars.flame_move_y_max))};--flame-scale-min:${esc(String(vars.flame_scale_min))};--flame-scale-max:${esc(String(vars.flame_scale_max))};--flame-bright-min:${esc(String(vars.flame_flicker_min))};--flame-bright-max:${esc(String(vars.flame_flicker_max))}"></div>`
      : '';

    // --- Mount ---
    this._mountHTML(stylesheet, gridLayout, { config, vars, lockEnabled, styleCard, weatherRainMarkup, flameMarkup });
  }

  _computeIcon(config, entity, targetAttrs, vars, states) {
    if (config.card_type === 'weather') {
      return this._getWeatherIcon(entity, states, vars);
    }
    if (config.icon) return config.icon;

    let icon = (config.card_type === 'fireplace') ? 'mdi:fire' : ((config.card_type === 'fan') ? 'mdi:fan' : 'mdi:lightbulb');
    const stateStr = entity ? entity.state : '';
    if (vars.icon_name) {
      icon = vars.icon_name;
    } else if (vars.icon_on || vars.icon_off) {
      const isActive = ['on', 'open', 'playing', 'heating', 'cooling'].includes(stateStr);
      if (isActive && vars.icon_on) icon = vars.icon_on;
      else if (!isActive && vars.icon_off) icon = vars.icon_off;
    } else if (targetAttrs.icon) {
      icon = targetAttrs.icon;
    }
    return icon;
  }

  _computeIconColor(config, targetAttrs, vars, stateStr, active, fireplace) {
    let iconColor = 'var(--secondary-text-color)';

    if (config.card_type === 'climate') {
      const hvacAction = String(targetAttrs.hvac_action || '').toLowerCase();
      const hvacMode = String(targetAttrs.hvac_mode || stateStr || '').toLowerCase();
      const combined = hvacAction || hvacMode;
      if (combined.includes('cool')) iconColor = vars.cool_color;
      else if (combined.includes('heat')) iconColor = vars.heat_color;
      else if (combined.includes('auto')) iconColor = vars.auto_color;
      else if (combined.includes('fan')) iconColor = vars.fan_color;
      else if (combined.includes('dry')) iconColor = vars.dry_color;
    } else if (config.card_type === 'fireplace') {
      if (stateStr === 'unavailable') return '#777';
      if (fireplace) return fireplace.color;
    } else if (config.card_type === 'fan') {
      if (stateStr === 'unavailable') return vars.fan_unavailable_color;
      if (active || stateStr === 'on') return vars.fan_on_color;
      return vars.fan_off_color;
    } else if (active || stateStr === 'on') {
      if (vars.icon_color_matches_light === false) {
        iconColor = 'inherit';
      } else {
        iconColor = this._computeActiveColor(targetAttrs, vars, this._resolvedConfig || this._config);
      }
    }
    return iconColor;
  }

  _computeSubtitle(config, entity, targetAttrs, vars, stateStr, fireplace, fanInfo) {
    if (config.card_type === 'climate') return ''; // handled structurally in climate layout

    let subtitleText = '';
    if (vars.subtitle) {
      subtitleText = vars.subtitle;
    } else if (config.card_type === 'fireplace') {
      subtitleText = fireplace ? fireplace.label : '';
    } else if (config.card_type === 'fan') {
      subtitleText = fanInfo ? fanInfo.label : '';
    } else if (entity) {
      if (targetAttrs.brightness != null) {
        subtitleText = `${Math.round(targetAttrs.brightness / 2.54)}%`;
      } else {
        subtitleText = stateStr === 'on' ? 'On' : stateStr === 'off' ? 'Off'
          : stateStr.charAt(0).toUpperCase() + stateStr.slice(1);
      }
    }
    return subtitleText;
  }

  _computeCardBackground(config, targetAttrs, vars, stateStr, fireplace) {
    let cardBackground = 'var(--ha-card-background, var(--card-background-color))';
    let cardBorder = '1px solid rgba(255,255,255,0.06)';

    if (config.card_type === 'climate') {
      const hvacAction = String(targetAttrs.hvac_action || '').toLowerCase();
      const hvacMode = String(targetAttrs.hvac_mode || stateStr || '').toLowerCase();
      const s = hvacAction || hvacMode;
      let clr = vars.idle_color;
      if (s.includes('cool')) clr = vars.cool_color;
      else if (s.includes('heat')) clr = vars.heat_color;
      else if (s.includes('auto')) clr = vars.auto_color;
      else if (s.includes('fan')) clr = vars.fan_color;
      else if (s.includes('dry')) clr = vars.dry_color;
      else if (s === 'off') clr = vars.off_color;
      else if (s === 'unavailable') clr = vars.unavailable_color;

      const alpha = Math.max(0, Math.min(1, Number(vars.bg_tint_alpha)));
      let tint = clr;
      if (String(clr).startsWith('#') && clr.length === 7) {
        tint = clr + Math.round(alpha * 255).toString(16).padStart(2, '0');
      }
      cardBackground = `linear-gradient(0deg, ${tint}, transparent 70%), var(--ha-card-background, var(--card-background-color))`;
    } else if (config.card_type === 'fireplace') {
      // Flat bottom tint in the flame color (the animated flame layer adds motion)
      if (fireplace && vars.fireplace_full_glow !== false) {
        const c = this._hexToRgb(fireplace.color);
        const a = Math.max(0, Math.min(1, Number(vars.fireplace_glow_alpha ?? 0.26)));
        cardBackground = `linear-gradient(0deg, rgba(${c.r},${c.g},${c.b},"${a}) 0%, transparent 75%), var(--ha-card-background, var(--card-background-color))`;
      }
    } else if (['on', 'open'].includes(stateStr)) {
      cardBackground = `linear-gradient(145deg, ${vars.accent}1A, var(--ha-card-background, var(--card-background-color)))`;
      cardBorder = `1px solid ${vars.accent}66`;
    }

    return { cardBackground, cardBorder };
  }

  _buildStandardLayout({ config, vars, icon, resolvedPicture, subtitleText, entity, fanInfo, fireplace,
    styleImgCell, styleIcon, styleEntityPicture, styleBadge, styleName, styleState, styleLabel }) {
    const esc = DPCustomButtonCard._esc;
    const stateHidden = (config.show_state === false) ? 'display:none;' : '';
    const labelHidden = (config.show_label === false || !config.label) ? 'display:none;' : '';
    const name = config.name || (entity ? entity.attributes.friendly_name : 'Button');

    let fanSpinStyle = '';
    if (fanInfo && !fanInfo.off) {
      const spinDur = fanInfo.tier === 'low' ? vars.fan_spin_low : (fanInfo.tier === 'med' ? vars.fan_spin_med : vars.fan_spin_high);
      fanSpinStyle = `animation:dp-fan-spin ${esc(String(spinDur))} linear infinite;`;
    }

    return `
      <div class="grid-container standard">
        <div class="icon-area" style="${styleImgCell}">
          ${resolvedPicture
            ? `<img src="${esc(resolvedPicture)}" class="entity-img" style="${styleEntityPicture}" alt=""/>`
            : `<ha-icon icon="${esc(icon)}" style="${styleIcon}${fanSpinStyle}"></ha-icon>`}
        </div>
        <div class="badge-area" style="${styleBadge}">${vars.badge ? `<span>${esc(vars.badge)}</span>` : ''}</div>
        <div class="name-area" style="${styleName}">${esc(name)}</div>
        <div class="state-area" style="${stateHidden}${styleState}">${esc(subtitleText)}</div>
        <div class="label-area" style="${labelHidden}${styleLabel}">${esc(config.label || '')}</div>
        <div class="indicator-area" style="${vars.show_state_dot ? '' : 'display:none;'}"></div>
      </div>`;
  }

  _buildClimateLayout({ config, vars, icon, targetAttrs, states,
    styleImgCell, styleIcon, styleBadge, styleName, styleLabel }) {
    const esc = DPCustomButtonCard._esc;

    let curTemp = targetAttrs.current_temperature || '--';
    if (vars.ambient_sensor && states[vars.ambient_sensor]) {
      curTemp = states[vars.ambient_sensor].state;
    }

    let setpointMarkup = '';
    if (vars.show_setpoint && targetAttrs.temperature != null) {
      setpointMarkup = `<span class="setpoint">\u00b7 Target ${esc(targetAttrs.temperature)}\u00b0</span>`;
    }

    let subMarkup = '';
    if (vars.show_humidity && targetAttrs.current_humidity != null) {
      subMarkup = `RH ${esc(targetAttrs.current_humidity)}%`;
    } else if (vars.show_mode) {
      subMarkup = esc(String(targetAttrs.hvac_mode || '').toUpperCase());
    }

    const name = config.name || targetAttrs.friendly_name || 'Climate';
    const labelHiddenClimate = (config.show_label === false || !config.label) ? 'display:none;' : '';

    return `
      <div class="grid-container climate">
        <div class="icon-area" style="${styleImgCell}"><ha-icon icon="${esc(icon)}" style="${styleIcon}"></ha-icon></div>
        <div class="badge-area" style="${styleBadge}">${vars.badge ? `<span>${esc(vars.badge)}</span>` : ''}</div>
        <div class="name-area" style="${styleName}">${esc(name)}</div>
        <div class="temp-area">${esc(curTemp)}\u00b0</div>
        <div class="footer-area">${setpointMarkup} <span class="sub-footer">${subMarkup}</span></div>
        <div class="label-area" style="${labelHiddenClimate}${styleLabel}">${esc(config.label || '')}</div>
      </div>`;
  }

  _buildStylesheet({ config, vars, iconColor, active, cardBackground, cardBorder, boxShadow,
    underGlowStyle, glowStyle, extraStyles, lockEnabled, flexAlignment }) {
    const esc = DPCustomButtonCard._esc;
    const rainColor = esc(vars.weather_rain_color || '#4fc3f7');

    return `
      :host {
        display: block;
        width: 100%;
        aspect-ratio: ${config.aspect_ratio};
      }
      ha-card {
        position: relative;
        width: 100%;
        height: 100%;
        padding: 10px;
        border-radius: 22px;
        border: ${cardBorder};
        background: ${cardBackground};
        box-shadow: ${boxShadow};
        transition: box-shadow 0.25s ease, transform 0.08s ease;
        overflow: hidden;
        box-sizing: border-box;
        cursor: pointer;
        user-select: none;
      }
      ha-card:active {
        transform: scale(0.97);
      }
      .grid-container {
        display: grid;
        width: 100%;
        height: 100%;
        box-sizing: border-box;
      }
      .grid-container.standard {
        grid-template-areas: "i badge" "n n" "s s" "label label";
        grid-template-columns: 1fr auto;
        grid-template-rows: auto auto auto 1fr;
      }
      .grid-container.climate {
        grid-template-areas: "i badge" "n n" "temp temp" "footer footer" "label label";
        grid-template-columns: 1fr auto;
        grid-template-rows: auto auto auto auto auto;
      }
      .label-area {
        grid-area: label; justify-self: center; text-align: center; margin-top: 2px;
        font-size: ${vars.label_font_css}; opacity: 0.85; color: var(--secondary-text-color); z-index: 2;
      }
      .icon-area {
        grid-area: i;
        position: relative;
        z-index: 3;
        display: flex;
        justify-content: ${flexAlignment};
        align-items: center;
      }
      .entity-img {
        width: ${config.size};
        height: ${config.size};
        border-radius: 8px;
        object-fit: cover;
      }
      ha-icon {
        --mdc-icon-size: ${config.card_type === 'climate' ? vars.icon_size_css : config.size};
        color: ${iconColor};
        filter: ${active ? 'drop-shadow(0 6px 10px rgba(0,0,0,0.35))' : 'none'};
      }
      .badge-area {
        grid-area: badge; align-self: start; justify-self: end;
        background: ${vars.badge ? 'var(--accent-color)' : 'transparent'};
        color: var(--text-primary-color, white); border-radius: 999px;
        min-width: 22px; height: 22px; line-height: 22px; text-align: center;
        font-size: 0.75em; box-shadow: 0 2px 6px rgba(0,0,0,0.35); padding: 0 6px;
        display: ${vars.badge ? 'block' : 'none'}; z-index: 4;
      }
      .name-area {
        grid-area: n; margin-top: 8px; font-weight: 400; justify-self: center; text-align: center;
        color: var(--primary-text-color); z-index: 2;
        font-size: ${vars.name_font_css};
      }
      .state-area {
        grid-area: s; justify-self: center; text-align: center; margin-top: 2px;
        font-size: ${vars.state_font_css};
        opacity: 0.85; color: var(--secondary-text-color); z-index: 2;
      }
      .temp-area {
        grid-area: temp; font-size: ${vars.temp_font_css}; line-height: 1; font-weight: 700;
        letter-spacing: -0.5px; color: var(--primary-text-color); align-self: center;
        justify-self: center; z-index: 3;
      }
      .footer-area {
        grid-area: footer; font-size: ${vars.set_font_css}; opacity: 0.9;
        color: var(--secondary-text-color); justify-self: center; text-align: center; z-index: 3;
      }
      .sub-footer { font-size: ${vars.sub_font_css}; display: block; }
      .indicator-area {
        position: absolute; right: 10px; bottom: 10px; width: 4px; height: 4px; border-radius: 50%;
        box-shadow: 0 0 0 2px var(--ha-card-background, var(--card-background-color));
        background: ${active ? '#2ecc71' : '#ff4d4d'}; z-index: 5;
      }

      /* Layer Styling */
      .layer { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0; }
      .gloss-layer {
        mix-blend-mode: screen; display: ${vars.show_gloss ? 'block' : 'none'};
        background: linear-gradient(180deg, rgba(255,255,255,${vars.gloss_top_opacity ?? 0.18}) 0%, rgba(255,255,255,${vars.gloss_mid_opacity ?? 0.06}) ${vars.gloss_mid_stop ?? 25}%, transparent ${vars.gloss_break_stop ?? 46}%);
      }
      .underglow-layer {
        background: ${underGlowStyle.bg}; opacity: ${underGlowStyle.opacity}; transition: opacity 0.25s ease;
      }
      .glow-layer {
        background: ${glowStyle.bg}; opacity: ${glowStyle.opacity}; transition: opacity 0.25s ease;
      }

      /* Rain Animation Overlay Engine */
      .rb-rain { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; overflow: hidden; z-index: 0; }
      .rb-puddle {
        position: absolute; left: 0; right: 0; bottom: 0; height: var(--puddle-h, 12%); filter: blur(.6px); z-index: 0;
        background:
          radial-gradient(60% 140% at 50% 130%, rgba(${this._hexToRgb(rainColor)}, 0.6) 0%, transparent 75%),
          linear-gradient(to top, rgba(${this._hexToRgb(rainColor)}, 0.35) 0%, transparent 100%);
      }
      @supports (background: color-mix(in srgb, red 50%, transparent)) {
        .rb-puddle {
          background:
            radial-gradient(60% 140% at 50% 130%, color-mix(in srgb, var(--rb-rain-color, ${rainColor}) 60%, transparent) 0%, transparent 75%),
            linear-gradient(to top, color-mix(in srgb, var(--rb-rain-color, ${rainColor}) 35%, transparent) 0%, transparent 100%);
        }
      }
      .rb-drop {
        position: absolute; left: var(--x); top: -12%; width: 2px; --drop-h: 12%; height: var(--drop-h);
        border-radius: 2px; background: var(--rb-rain-color, ${rainColor}); opacity: .9; z-index: 2;
        animation: rb-fall-top var(--dur, 1.1s) linear var(--delay, 0s) infinite;
      }
      .rb-ripple {
        position: absolute; top: calc(100% - var(--puddle-h, 12%)); left: var(--x);
        transform: translate(-50%, 0); width: 0; height: 0; border-radius: 999px; opacity: 0;
        mix-blend-mode: screen; z-index: 3;
        border: 2px solid rgba(${this._hexToRgb(rainColor)}, 0.7);
        filter: drop-shadow(0 0 2px rgba(${this._hexToRgb(rainColor)}, 0.6));
        animation: rb-ring var(--dur, 1.1s) ease-out var(--delay, 0s) infinite;
      }
      @supports (border-color: color-mix(in srgb, red 50%, transparent)) {
        .rb-ripple {
          border-color: color-mix(in srgb, var(--rb-rain-color, ${rainColor}) 70%, transparent);
          filter: drop-shadow(0 0 2px color-mix(in srgb, var(--rb-rain-color, ${rainColor}) 60%, transparent));
        }
      }
      @keyframes rb-fall-top {
        0%   { top: -12%; opacity: .5; }
        85%  { opacity: .95; }
        100% { top: calc(100% - var(--puddle-h, 12%) - var(--drop-h, 12%)); }
      }
      @keyframes rb-ring {
        0%   { opacity: .35; width: 8px; height: 4px; }
        70%  { opacity: .20; }
        100% { opacity: 0; width: 28px; height: 12px; }
      }

      /* Fireplace flame animation */
      .flame-layer {
        position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1;
        background: radial-gradient(ellipse 95% 75% at 50% 92%, var(--flame-color, #ff3b3b) 0%, transparent 64%);
        opacity: .5; transform-origin: 50% 100%;
        animation: dp-flame-move var(--flame-speed, 2.8s) ease-in-out infinite alternate,
                   dp-flame-flicker var(--flame-flicker-speed, 1.3s) ease-in-out infinite;
      }
      @keyframes dp-flame-move {
        from { transform: translateY(var(--flame-y-min, 0%)) scaleY(var(--flame-scale-max, .95)); }
        to   { transform: translateY(var(--flame-y-max, -4%)) scaleY(var(--flame-scale-min, 1)); }
      }
      @keyframes dp-flame-flicker {
        0%, 100% { filter: brightness(var(--flame-bright-min, .92)); }
        50%      { filter: brightness(var(--flame-bright-max, 1.08)); }
      }

      /* Fan spin animation */
      @keyframes dp-fan-spin { to { transform: rotate(360deg); } }

      /* User-supplied extra_styles (raw CSS) */
      ${extraStyles}

      /* Lock / double-tap-to-unlock overlay */
      @keyframes dp-locked-shake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-4px); }
        40% { transform: translateX(4px); }
        60% { transform: translateX(-3px); }
        80% { transform: translateX(3px); }
      }
      @keyframes dp-armed-pulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(255,179,0,0.55); }
        50% { box-shadow: 0 0 0 6px rgba(255,179,0,0); }
      }
      ha-card.locked-shake { animation: dp-locked-shake 0.3s ease; }
      ha-card.is-locked { filter: grayscale(0.5); opacity: 0.85; }
      ha-card.is-armed { animation: dp-armed-pulse 1.1s ease-in-out infinite; }
      .lock-badge {
        position: absolute; top: 8px; left: 8px; z-index: 6;
        width: 20px; height: 20px; display: flex; align-items: center; justify-content: center;
        border-radius: 50%; background: rgba(0,0,0,0.4);
        color: ${lockEnabled ? (this._locked ? 'var(--warning-color, #ffb300)' : 'var(--success-color, #4caf50)') : 'inherit'};
      }
      .lock-badge ha-icon { --mdc-icon-size: 13px; }`;
  }

  _mountHTML(stylesheet, gridLayout, { config, vars, lockEnabled, styleCard, weatherRainMarkup, flameMarkup }) {
    const esc = DPCustomButtonCard._esc;
    const name = config.name || (this._lastEntity ? this._lastEntity.attributes.friendly_name : 'Button');
    const cardClass = [
      lockEnabled && this._locked ? 'is-locked' : '',
      lockEnabled && !this._locked ? 'is-armed' : ''
    ].filter(Boolean).join(' ');

    this.shadowRoot.innerHTML = `
      <style>${stylesheet}</style>
      <ha-card id="button-surface" class="${cardClass}"
        role="button" tabindex="0" aria-label="${esc(name)}"
        style="--rb-rain-color: ${esc(vars.weather_rain_color || '#4fc3f7')};${styleCard}">
        <div class="layer gloss-layer"></div>
        <div class="layer underglow-layer"></div>
        <div class="layer glow-layer" style="${config.card_type === 'weather' && vars.weather_disable_base_glow ? 'display:none;opacity:0;' : ''}"></div>
        ${flameMarkup || ''}
        ${weatherRainMarkup}
        ${gridLayout}
        ${lockEnabled ? `<div class="lock-badge" aria-hidden="true"><ha-icon icon="${this._locked ? 'mdi:lock' : 'mdi:lock-open-variant'}"></ha-icon></div>` : ''}
      </ha-card>`;
  }

  // =========================================================================
  // Fireplace / Fan
  // =========================================================================

  _computeFireplaceLevel(entity, targetAttrs, vars) {
    if (!entity || entity.state === 'unavailable') return null;
    let raw = null;
    if (vars.fireplace_attr && targetAttrs[vars.fireplace_attr] != null) {
      raw = targetAttrs[vars.fireplace_attr];
    } else {
      for (const key of ['preset_mode', 'flame', 'level']) {
        if (targetAttrs[key] != null) { raw = targetAttrs[key]; break; }
      }
      if (raw == null) raw = entity.state;
    }
    const norm = String(raw).trim().toLowerCase();
    const matchList = (list) => (Array.isArray(list) ? list : []).some((v) => String(v).trim().toLowerCase() === norm);

    let level = null, label = '', color = '';
    if (matchList(vars.fireplace_high_states)) { level = 'high'; label = 'High'; color = vars.fireplace_high_color; }
    else if (matchList(vars.fireplace_low_states)) { level = 'low'; label = 'Low'; color = vars.fireplace_low_color; }
    else if (matchList(vars.fireplace_noheat_states)) { level = 'noheat'; label = 'No Heat'; color = vars.fireplace_noheat_color; }
    return level ? { level, label, color } : null;
  }

  _computeFanSpeed(entity, vars) {
    if (!entity || entity.state === 'unavailable') return null;
    const attrs = entity.attributes || {};
    const mode = String(vars.fan_value_attr || 'auto').toLowerCase();

    const mapLegacy = (v) => {
      if (v == null) return null;
      const s = String(v).trim().toLowerCase();
      if (s === 'off') return 0;
      if (s === '1' || s === 'low') return 33;
      if (s === '2' || s === 'medium' || s === 'med') return 66;
      if (s === '3' || s === 'high' || s === 'on') return 100;
      const n = Number(v);
      return isFinite(n) ? Math.max(0, Math.min(100, n)) : null;
    };

    let pct = null;
    if (mode === 'percentage') {
      pct = attrs.percentage != null ? Number(attrs.percentage) : null;
    } else if (mode === 'speed') {
      pct = mapLegacy(attrs.speed);
    } else if (mode === 'preset_mode') {
      pct = mapLegacy(attrs.preset_mode != null ? attrs.preset_mode : entity.state);
    } else { // auto: prefer percentage, then speed, then preset_mode
      if (attrs.percentage != null) pct = Number(attrs.percentage);
      else if (attrs.speed != null) pct = mapLegacy(attrs.speed);
      else if (attrs.preset_mode != null) pct = mapLegacy(attrs.preset_mode);
    }

    if (entity.state === 'off') return { pct: 0, tier: 'off', off: true, label: 'Off' };
    if (pct == null || !isFinite(pct)) {
      // On but no speed data available — spin at medium pace with a generic label
      return { pct: null, tier: 'med', off: false, label: 'On' };
    }
    pct = Math.max(0, Math.min(100, Number(pct)));
    if (pct <= 0) return { pct: 0, tier: 'off', off: true, label: 'Off' };

    const lowT = Number(vars.fan_low_threshold ?? 33);
    const medT = Number(vars.fan_med_threshold ?? 66);
    let tier;
    if (pct <= lowT) tier = 'low';
    else if (pct <= medT) tier = 'med';
    else tier = 'high';

    const labels = vars.fan_speed_labels || {};
    const label = (labels[pct] != null) ? String(labels[pct]) : `${Math.round(pct)}%`;
    return { pct, tier, off: false, label };
  }

  // =========================================================================
  // Color Calculators
  // =========================================================================

  _computeActiveColor(attrs, vars, config) {
    const eff = (attrs.effect || attrs.movie || attrs.playlist);
    if (eff) {
      const raw = String(eff).toLowerCase().replace(/^\d+\s+/, '');
      const map = config.twinkly_effect_map || {};
      const matched = this._matchTwinklyEffect(raw, map);
      if (matched) return matched;
    }
    if (Array.isArray(attrs.rgb_color)) {
      return `rgb(${attrs.rgb_color.join(',')})`;
    }
    if (Array.isArray(attrs.hs_color)) {
      let l = 55;
      if (attrs.brightness != null) l = Math.max(35, Math.min(65, 30 + (attrs.brightness / 255) * 35));
      return `hsl(${Math.round(attrs.hs_color[0] || 0)}, ${Math.round(attrs.hs_color[1] || 0)}%, ${Math.round(l)}%)`;
    }
    if (attrs.color_temp_kelvin != null) {
      const k = Math.max(2000, Math.min(6500, attrs.color_temp_kelvin));
      return DPCustomButtonCard._kelvinToHsl(k);
    }
    return vars.accent || 'var(--accent-color)';
  }

  _computeUnderGlow(attrs, vars, config, active) {
    const ox = vars.glow_origin_x, oy = vars.glow_origin_y;
    const makeGrad = (col) => `radial-gradient(120% 85% at ${ox}% ${oy}%, ${col}, transparent 80%)`;

    if (config.card_type === 'fireplace') return { bg: 'transparent', opacity: 0 }; // flame layer handles it
    if (config.card_type === 'fan') {
      const c = this._hexToRgb(vars.fan_glow_color);
      const a = Math.max(0, Math.min(1, Number(vars.fan_glow_alpha ?? 0.3)));
      return { bg: makeGrad(`rgba(${c.r},${c.g},${c.b},"${a})`), opacity: active ? 1 : 0 };
    }

    const eff = (attrs.effect || attrs.movie || attrs.playlist);
    if (eff) {
      const raw = String(eff).toLowerCase().replace(/^\d+\s+/, '');
      const map = config.twinkly_effect_map || {};
      const matched = this._matchTwinklyEffect(raw, map);
      if (matched) return { bg: makeGrad(String(matched) + '33'), opacity: active ? 1 : 0 };
    }
    if (Array.isArray(attrs.rgb_color)) {
      return { bg: makeGrad(`rgba(${attrs.rgb_color.join(',')},0.18)`), opacity: active ? 1 : 0 };
    }
    if (Array.isArray(attrs.hs_color)) {
      return { bg: makeGrad(`hsla(${Math.round(attrs.hs_color[0] || 0)},${Math.round(attrs.hs_color[1] || 0)}%,55%,0.18)`), opacity: active ? 1 : 0 };
    }
    if (attrs.color_temp_kelvin != null) {
      const k = Math.max(2000, Math.min(6500, attrs.color_temp_kelvin));
      return { bg: makeGrad(`hsla(${DPCustomButtonCard._kelvinToHsl(k).replace('hsl', 'hsla').replace(')', ',0.18)')}`), opacity: active ? 1 : 0 };
    }
    return { bg: makeGrad(String(vars.accent || 'var(--accent-color)') + '33'), opacity: active ? 1 : 0 };
  }

  _computeGlow(entity, attrs, vars, config, stateStr) {
    const ox = vars.glow_origin_x, oy = vars.glow_origin_y;
    const rx = vars.glow_radius_x, ry = vars.glow_radius_y;
    const fall = vars.glow_falloff;
    const makeGrad = (stops) => `radial-gradient(${rx}% ${ry}% at ${ox}% ${oy}%, ${stops}, transparent ${fall}%)`;

    if (config.card_type === 'fireplace') return { bg: 'transparent', opacity: 0 }; // flame layer handles it
    if (config.card_type === 'fan') {
      const c = this._hexToRgb(vars.fan_glow_color);
      const a = Math.max(0, Math.min(1, Number(vars.fan_glow_alpha ?? 0.3)));
      return { bg: makeGrad(`rgba(${c.r},${c.g},${c.b},"${a})`), opacity: (stateStr === 'on') ? 1 : 0 };
    }

    // Palette blending logic
    const eff = (attrs.effect || attrs.movie || attrs.playlist);
    if (eff && String(vars.twinkly_multi_mode).toLowerCase() === 'blend') {
      const raw = String(eff).toLowerCase().replace(/^\d+\s+/, '');
      const pals = config.twinkly_effect_palettes || {};
      let pal = null;
      for (const key of Object.keys(pals)) {
        if (raw.includes(key)) { pal = pals[key]; break; }
      }
      if (Array.isArray(pal) && pal.length) {
        const parts = [];
        for (let j = 0; j < pal.length; j++) {
          let c = String(pal[j]);
          if (c.startsWith('#') && c.length === 7) c += '88';
          const pct = 12 + Math.round(j * (48 / Math.max(1, pal.length - 1)));
          parts.push(`${c} ${pct}%`);
        }
        return { bg: makeGrad(parts.join(', ')), opacity: 1 };
      }
    }

    // Explicit solid targets
    if (Array.isArray(attrs.rgb_color)) {
      return { bg: makeGrad(`rgba(${attrs.rgb_color.join(',')},0.35)`), opacity: 1 };
    }
    if (Array.isArray(attrs.hs_color)) {
      return { bg: makeGrad(`hsla(${Math.round(attrs.hs_color[0] || 0)},${Math.round(attrs.hs_color[1] || 0)}%,55%,0.35)`), opacity: 1 };
    }
    if (attrs.color_temp_kelvin != null) {
      const k = Math.max(2000, Math.min(6500, attrs.color_temp_kelvin));
      return { bg: makeGrad(`hsla(${DPCustomButtonCard._kelvinToHsl(k).replace('hsl', 'hsla').replace(')', ',0.35)')}`), opacity: 1 };
    }

    // Fallbacks
    const s = stateStr.toLowerCase();
    const list = String(vars.glow_active_states || '').split(',').map(x => x.trim().toLowerCase());
    if (!list.includes(s)) return { bg: 'transparent', opacity: 0 };

    const id0 = String(entity?.entity_id || '').toLowerCase();
    const isLightEntity = (eid) => String(eid).split('.')[0] === 'light';
    const isLightish = id0.startsWith('light.') ||
      (Array.isArray(attrs.entity_id) && attrs.entity_id.some(isLightEntity));

    if (!isLightish && vars.glow_for_non_lights) {
      return { bg: makeGrad(String(vars.glow_non_light_color)), opacity: Number(vars.glow_non_light_opacity) };
    }

    return { bg: makeGrad(String(vars.accent)), opacity: 1 };
  }

  _matchTwinklyEffect(raw, map) {
    for (const key of Object.keys(map)) {
      if (raw.includes(key)) return map[key];
    }
    return null;
  }

  static _kelvinToHsl(kelvin) {
    const k = Math.max(2000, Math.min(6500, kelvin));
    const t = (k - 2000) / (6500 - 2000);
    return `hsl(${Math.round(25 + t * (210 - 25))}, 100%, 56%)`;
  }

  _hexToRgb(hex) {
    const h = String(hex).replace('#', '');
    if (h.length === 3) return `${parseInt(h[0]+h[0],16)},${parseInt(h[1]+h[1],16)},${parseInt(h[2]+h[2],16)}`;
    if (h.length === 6) return `${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)}`;
    return '79,195,247'; // fallback: #4fc3f7
  }

  // =========================================================================
  // Weather
  // =========================================================================

  _checkRainActive(vars, states) {
    if (vars.weather_rain_enabled) return true;
    const id = (vars.weather_rain_entity || '').trim();
    if (!id || !states[id]) return false;
    const v = String(states[id].state).toLowerCase();
    const n = parseFloat(v);
    if (!isNaN(n)) return n > 0;
    return ['on', 'wet', 'raining', 'rain', 'true', 'detected'].includes(v);
  }

  _generateRainDrops(vars) {
    const N = Math.max(4, Math.min(40, Number(vars.weather_rain_drops ?? 16)));
    const SPD = Math.max(0.6, Number(vars.weather_rain_speed ?? 1.1));
    const drops = [];
    for (let i = 0; i < N; i++) {
      drops.push({
        x: Math.round(Math.random() * 96 + 2),
        dur: (SPD * (0.6 + Math.random() * 0.9)).toFixed(2),
        delay: (i * (SPD / N)).toFixed(2)
      });
    }
    return drops;
  }

  _getWeatherRain(vars, states) {
    const active = this._checkRainActive(vars, states);
    if (!active) {
      this._rainDrops = null;
      return '';
    }
    // Generate positions once; reuse across re-renders until rain stops
    if (!this._rainDrops) {
      this._rainDrops = this._generateRainDrops(vars);
    }

    const H = Math.max(4, Math.min(25, Number(vars.weather_puddle_height ?? 12)));
    const parts = [`<div class="rb-puddle" style="--puddle-h:${H}%"></div>`];
    for (const d of this._rainDrops) {
      parts.push(`<span class="rb-drop" style="--x:${d.x}%;--dur:${d.dur}s;--delay:${d.delay}s;"></span>`);
      parts.push(`<span class="rb-ripple" style="--x:${d.x}%;--dur:${d.dur}s;--delay:${d.delay}s;--puddle-h:${H}%"></span>`);
    }
    return `<div class="rb-rain">${parts.join('')}</div>`;
  }

  _getWeatherIcon(entity, states, vars) {
    if (vars.weather_icon) return vars.weather_icon;
    const condId = vars.weather_condition_entity || (entity?.entity_id?.startsWith('weather.') ? entity.entity_id : '');
    const condRaw = condId ? String(states[condId]?.state || '').toLowerCase() : '';
    const cond = condRaw.replace('_', '-').replace(/\s+/g, '-');
    const prId = String(vars.weather_precip_entity || '');
    const pr = prId ? Number(states[prId]?.state) : NaN;
    const isNight = !!vars.weather_use_daynight && (states['sun.sun']?.state === 'below_horizon');

    const dayMap = {
      'sunny': 'mdi:weather-sunny', 'clear': 'mdi:weather-sunny', 'partlycloudy': 'mdi:weather-partly-cloudy',
      'partly-cloudy': 'mdi:weather-partly-cloudy', 'mostlycloudy': 'mdi:weather-partly-cloudy', 'cloudy': 'mdi:weather-cloudy',
      'overcast': 'mdi:weather-cloudy', 'fog': 'mdi:weather-fog', 'mist': 'mdi:weather-fog', 'haze': 'mdi:weather-hazy',
      'hazy': 'mdi:weather-hazy', 'wind': 'mdi:weather-windy', 'windy': 'mdi:weather-windy', 'breezy': 'mdi:weather-windy',
      'rain': 'mdi:weather-rainy', 'rainy': 'mdi:weather-rainy', 'pouring': 'mdi:weather-pouring', 'showers': 'mdi:weather-rainy',
      'drizzle': 'mdi:weather-rainy', 'lightning': 'mdi:weather-lightning', 'thunderstorm': 'mdi:weather-lightning',
      'lightning-rainy': 'mdi:weather-lightning-rainy', 'storm': 'mdi:weather-lightning', 'snow': 'mdi:weather-snowy',
      'snowy': 'mdi:weather-snowy', 'snowy-rainy': 'mdi:weather-snowy-rainy', 'sleet': 'mdi:weather-snowy-rainy',
      'hail': 'mdi:weather-hail', 'tornado': 'mdi:weather-tornado', 'hurricane': 'mdi:weather-hurricane', 'exceptional': 'mdi:alert-circle-outline'
    };

    const map = isNight
      ? { ...dayMap, 'sunny': 'mdi:weather-night', 'clear': 'mdi:weather-night', 'clear-night': 'mdi:weather-night', 'partlycloudy': 'mdi:weather-night-partly-cloudy', 'partly-cloudy': 'mdi:weather-night-partly-cloudy' }
      : dayMap;

    if (!cond && !isNaN(pr) && pr > 0) return pr > 8 ? 'mdi:weather-pouring' : 'mdi:weather-rainy';
    if (map[cond]) return map[cond];
    if (cond.includes('clear')) return isNight ? 'mdi:weather-night' : 'mdi:weather-sunny';
    if (/(partly.?cloud|mostly.?cloud)/.test(cond)) return isNight ? 'mdi:weather-night-partly-cloudy' : 'mdi:weather-partly-cloudy';
    if (/(shower|drizzle)/.test(cond)) return 'mdi:weather-rainy';
    if (/(lightning|thunder|storm)/.test(cond)) return (!isNaN(pr) && pr > 0) ? 'mdi:weather-lightning-rainy' : 'mdi:weather-lightning';
    if (/(snow|sleet)/.test(cond)) return 'mdi:weather-snowy';
    if (/hail/.test(cond)) return 'mdi:weather-hail';
    if (/(fog|mist|haze|smoke)/.test(cond)) return 'mdi:weather-fog';
    if (/(wind|breez)/.test(cond)) return 'mdi:weather-windy';
    if (/overcast|cloud/.test(cond)) return 'mdi:weather-cloudy';

    return vars.weather_fallback_icon;
  }

  // =========================================================================
  // Actions
  // =========================================================================

  _handleTap() {
    const lockCfg = this._config.lock;
    if (!lockCfg || !lockCfg.enabled) {
      this._handleAction('tap');
      return;
    }

    const now = Date.now();
    const isDoubleTap = !!this._lastTapTime && (now - this._lastTapTime < 350);
    this._lastTapTime = isDoubleTap ? 0 : now;

    if (this._locked) {
      if (isDoubleTap) {
        this._locked = false;
        clearTimeout(this._unlockTimeout);
        const duration = Number(lockCfg.duration ?? 5);
        if (duration > 0) {
          this._unlockTimeout = setTimeout(() => {
            this._locked = true;
            this._rendered = false; // force re-render on next hass update
            this.render(this._lastEntity, this._lastStates, this._hass);
          }, duration * 1000);
        }
        this.render(this._lastEntity, this._lastStates, this._hass);
      } else {
        this._playLockedShake();
      }
      return;
    }

    // Unlocked: fire the real action, then immediately re-lock.
    clearTimeout(this._unlockTimeout);
    this._locked = true;
    this._lastTapTime = 0; // prevent phantom double-tap on next tap
    this._handleAction('tap');
    this.render(this._lastEntity, this._lastStates, this._hass);
  }

  _playLockedShake() {
    const el = this.shadowRoot.getElementById('button-surface');
    if (!el) return;
    el.classList.remove('locked-shake');
    void el.offsetWidth; // force reflow to restart animation
    el.classList.add('locked-shake');
  }

  _handleAction(type) {
    // Use resolved config so [[[ ]]] templates in action fields are honoured
    const cfg = this._resolvedConfig || this._config;
    const actionCfg = type === 'tap' ? cfg.tap_action : cfg.hold_action;
    const action = actionCfg?.action || (type === 'tap' ? 'toggle' : 'more-info');

    if (action === 'none') return;

    // Haptic feedback (only for real actions)
    const hapticType = actionCfg?.haptic || (type === 'tap' ? 'light' : 'medium');
    this.dispatchEvent(new CustomEvent('haptic', { detail: hapticType, bubbles: true, composed: true }));

    this._performAction(action, actionCfg);
  }

  _performAction(action, actionCfg) {
    const hass = this._hass;
    const entityId = (actionCfg && actionCfg.entity) || this._config.entity;

    switch (action) {
      case 'toggle': {
        if (!hass || !entityId) return;
        // Fan cards toggle the control entity when one is configured and no explicit action entity given
        let targetEntity = entityId;
        const vCache = (this._resolvedConfig && this._resolvedConfig.variables) || {};
        if (this._config.card_type === 'fan' && !(actionCfg && actionCfg.entity) && vCache.fan_control_entity) {
          targetEntity = String(vCache.fan_control_entity);
        }
        hass.callService(targetEntity.split('.')[0], 'toggle', {}, { entity_id: targetEntity });
        return;
      }
      case 'call-service':
      case 'perform-action': {
        const serviceStr = (actionCfg && (actionCfg.perform_action || actionCfg.service)) || '';
        const dotIndex = serviceStr.indexOf('.');
        if (!hass || dotIndex < 0) return;
        const domain = serviceStr.slice(0, dotIndex);
        const service = serviceStr.slice(dotIndex + 1);
        const data = (actionCfg && (actionCfg.data || actionCfg.service_data)) || {};
        const target = (actionCfg && actionCfg.target) || (entityId ? { entity_id: entityId } : undefined);
        hass.callService(domain, service, data, target);
        return;
      }
      case 'more-info': {
        if (!entityId) return;
        this.dispatchEvent(new CustomEvent('hass-more-info', {
          detail: { entityId },
          bubbles: true,
          composed: true
        }));
        return;
      }
      case 'navigate': {
        const path = actionCfg && actionCfg.navigation_path;
        if (!path) return;
        const replace = !!(actionCfg && actionCfg.navigation_replace);
        if (replace) history.replaceState(null, '', path);
        else history.pushState(null, '', path);
        window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace }, bubbles: true, composed: true }));
        return;
      }
      case 'url': {
        const url = actionCfg && actionCfg.url_path;
        if (!url) return;
        window.open(url, (actionCfg && actionCfg.new_tab === false) ? '_self' : '_blank');
        return;
      }
      default:
        return;
    }
  }
}

customElements.define('dp-custom-button-card', DPCustomButtonCard);

// Lovelace Custom Card Previewer registry injection block
window.customCards = window.customCards || [];
window.customCards.push({
  type: "dp-custom-button-card",
  name: "DP Custom Button Card",
  preview: true,
  description: "Advanced UI Component matching realistic lighting, climate, fireplace & fan variants, and wet physics."
});