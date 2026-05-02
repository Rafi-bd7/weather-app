/* Particle background + weather ambient FX */
class ParticleSystem {
    constructor() {
        this.canvas = document.getElementById('bgCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.stars = [];
        this.orbs = [];
        this.weatherParticles = [];
        this.currentWeather = 'clear';
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.initStars();
        this.initOrbs();
        this.raf = requestAnimationFrame(() => this.loop());
    }

    resize() {
        this.canvas.width  = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    initStars() {
        this.stars = [];
        for (let i = 0; i < 160; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                r: Math.random() * 1.2 + 0.2,
                alpha: Math.random() * 0.5 + 0.1,
                phase: Math.random() * Math.PI * 2,
                speed: Math.random() * 0.018 + 0.004,
                dx: (Math.random() - 0.5) * 0.12,
                dy: (Math.random() - 0.5) * 0.08
            });
        }
    }

    initOrbs() {
        this.orbs = [];
        const colors = ['0,212,255', '124,58,237', '0,212,255', '56,189,248'];
        for (let i = 0; i < 7; i++) {
            this.orbs.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                r: 60 + Math.random() * 120,
                alpha: 0.025 + Math.random() * 0.03,
                color: colors[i % colors.length],
                dx: (Math.random() - 0.5) * 0.3,
                dy: (Math.random() - 0.5) * 0.2
            });
        }
    }

    setWeather(code) {
        this.weatherParticles = [];
        if ([51,53,55,61,63,65,80,81,82].includes(code)) this.currentWeather = 'rain';
        else if ([71,73,75,77,85,86].includes(code))     this.currentWeather = 'snow';
        else if ([0,1].includes(code))                   this.currentWeather = 'clear';
        else                                              this.currentWeather = 'other';
        this.spawnWeatherParticles();
    }

    spawnWeatherParticles() {
        const count = this.currentWeather === 'rain' ? 60 : this.currentWeather === 'snow' ? 40 : 0;
        for (let i = 0; i < count; i++) {
            if (this.currentWeather === 'rain') {
                this.weatherParticles.push({
                    x: Math.random() * this.canvas.width,
                    y: Math.random() * this.canvas.height,
                    len: 8 + Math.random() * 12,
                    speed: 6 + Math.random() * 6,
                    alpha: 0.1 + Math.random() * 0.15,
                    type: 'rain'
                });
            } else if (this.currentWeather === 'snow') {
                this.weatherParticles.push({
                    x: Math.random() * this.canvas.width,
                    y: Math.random() * this.canvas.height,
                    r: 1.5 + Math.random() * 2.5,
                    speed: 0.6 + Math.random() * 1.2,
                    drift: (Math.random() - 0.5) * 0.5,
                    alpha: 0.3 + Math.random() * 0.4,
                    phase: Math.random() * Math.PI * 2,
                    type: 'snow'
                });
            }
        }
    }

    drawBackground() {
        // Deep gradient background
        const grad = this.ctx.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
        grad.addColorStop(0, '#04060e');
        grad.addColorStop(0.5, '#050918');
        grad.addColorStop(1, '#04060e');
        this.ctx.fillStyle = grad;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    loop() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawBackground();

        // Draw orbs
        this.orbs.forEach(o => {
            const g = this.ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
            g.addColorStop(0, `rgba(${o.color},${o.alpha})`);
            g.addColorStop(1, `rgba(${o.color},0)`);
            this.ctx.beginPath();
            this.ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
            this.ctx.fillStyle = g;
            this.ctx.fill();
            o.x += o.dx; o.y += o.dy;
            if (o.x < -o.r) o.x = this.canvas.width + o.r;
            if (o.x > this.canvas.width + o.r) o.x = -o.r;
            if (o.y < -o.r) o.y = this.canvas.height + o.r;
            if (o.y > this.canvas.height + o.r) o.y = -o.r;
        });

        // Draw stars
        this.stars.forEach(s => {
            s.phase += s.speed;
            const a = s.alpha * (0.6 + 0.4 * Math.sin(s.phase));
            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(255,255,255,${a})`;
            this.ctx.fill();
            s.x += s.dx; s.y += s.dy;
            if (s.x < 0) s.x = this.canvas.width;
            if (s.x > this.canvas.width) s.x = 0;
            if (s.y < 0) s.y = this.canvas.height;
            if (s.y > this.canvas.height) s.y = 0;
        });

        // Weather particles
        this.weatherParticles.forEach(p => {
            if (p.type === 'rain') {
                this.ctx.beginPath();
                this.ctx.moveTo(p.x, p.y);
                this.ctx.lineTo(p.x - 1, p.y + p.len);
                this.ctx.strokeStyle = `rgba(147,197,253,${p.alpha})`;
                this.ctx.lineWidth = 1;
                this.ctx.stroke();
                p.y += p.speed;
                p.x -= 0.5;
                if (p.y > this.canvas.height) { p.y = -p.len; p.x = Math.random() * this.canvas.width; }
            } else if (p.type === 'snow') {
                p.phase += 0.02;
                p.x += Math.sin(p.phase) * p.drift;
                p.y += p.speed;
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                this.ctx.fillStyle = `rgba(255,255,255,${p.alpha})`;
                this.ctx.fill();
                if (p.y > this.canvas.height) { p.y = -p.r; p.x = Math.random() * this.canvas.width; }
            }
        });

        this.raf = requestAnimationFrame(() => this.loop());
    }
}

// Boot particle system
const particles = new ParticleSystem();
