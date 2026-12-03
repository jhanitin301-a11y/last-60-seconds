import Phaser from 'phaser'
import './style.css'

type Zombie = {
  container: Phaser.GameObjects.Container
  health: number
  speed: number
}

type Bullet = {
  object: Phaser.GameObjects.Arc
  vx: number
  vy: number
  life: number
}

class GameScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private zombies: Zombie[] = []
  private bullets: Bullet[] = []

  private keys!: any
  private modeKey!: Phaser.Input.Keyboard.Key
  private restartKey!: Phaser.Input.Keyboard.Key

  private playerSpeed = 260
  private playerHealth = 100
  private maxHealth = 100

  private kills = 0
  private survivalTime = 0
  private shootCooldown = 0
  private contactCooldown = 0

  private shootingMode: 'auto' | 'manual' = 'auto'
  private gameOver = false

  private healthFill!: Phaser.GameObjects.Rectangle
  private healthText!: Phaser.GameObjects.Text
  private modeText!: Phaser.GameObjects.Text
  private zombieText!: Phaser.GameObjects.Text
  private killText!: Phaser.GameObjects.Text
  private timerText!: Phaser.GameObjects.Text

  constructor() {
    super('GameScene')
  }

  create() {
    const worldWidth = 2400
    const worldHeight = 1600

    this.physics.world.setBounds(0, 0, worldWidth, worldHeight)

    // CITY BACKGROUND
    this.add.rectangle(
      1200, 800, worldWidth, worldHeight, 0x252b2c
    )

    const roads = this.add.graphics()
    roads.fillStyle(0x343a3b, 1)

    for (let x = 200; x < worldWidth; x += 600) {
      roads.fillRect(x, 0, 150, worldHeight)
    }

    for (let y = 200; y < worldHeight; y += 500) {
      roads.fillRect(0, y, worldWidth, 130)
    }

    // BUILDINGS
    for (let x = 40; x < worldWidth; x += 600) {
      for (let y = 40; y < worldHeight; y += 500) {
        const building = this.add.rectangle(
          x + 240, y + 180, 260, 280, 0x424747
        )

        building.setStrokeStyle(5, 0x666d6d)

        this.add.rectangle(
          x + 240, y + 180, 210, 225, 0x303738
        )
      }
    }

    // PLAYER
    this.createPlayer(1200, 800)

    this.cameras.main.setBounds(
      0, 0, worldWidth, worldHeight
    )

    this.cameras.main.startFollow(
      this.player, true, 0.08, 0.08
    )

    // CONTROLS
    this.keys = this.input.keyboard!.addKeys(
      'W,A,S,D,UP,DOWN,LEFT,RIGHT'
    )

    this.modeKey = this.input.keyboard!.addKey('F')
    this.restartKey = this.input.keyboard!.addKey('R')

    this.createHUD()

    // ZOMBIE SPAWNING
    this.time.addEvent({
      delay: 2200,
      callback: this.spawnZombie,
      callbackScope: this,
      loop: true
    })
  }

  createPlayer(x: number, y: number) {
    this.player = this.add.container(x, y)

    this.player.add(
      this.add.ellipse(0, 13, 38, 17, 0x000000, 0.4)
    )

    this.player.add(
      this.add.rectangle(-12, 1, 12, 23, 0x76532e)
    )

    this.player.add(
      this.add.circle(0, 0, 14, 0x2478a5)
    )

    this.player.add(
      this.add.circle(0, -13, 9, 0xd9a477)
    )

    this.player.add(
      this.add.arc(0, -16, 9, 180, 360, false, 0x292522)
    )

    // PISTOL
    this.player.add(
      this.add.rectangle(17, -5, 20, 6, 0x222222)
    )

    this.player.setDepth(10)
  }

  spawnZombie() {
    if (this.gameOver || this.zombies.length >= 35) return

    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2)
    const distance = Phaser.Math.Between(420, 550)

    const x = Phaser.Math.Clamp(
      this.player.x + Math.cos(angle) * distance,
      30, 2370
    )

    const y = Phaser.Math.Clamp(
      this.player.y + Math.sin(angle) * distance,
      30, 1570
    )

    const zombie = this.add.container(x, y)

    zombie.add(
      this.add.ellipse(0, 12, 35, 15, 0x000000, 0.4)
    )

    zombie.add(
      this.add.circle(0, 0, 15, 0x528b45)
    )

    zombie.add(
      this.add.circle(0, -13, 10, 0x83a85a)
    )

    zombie.add(
      this.add.circle(-4, -15, 2, 0xff3333)
    )

    zombie.add(
      this.add.circle(4, -15, 2, 0xff3333)
    )

    zombie.setDepth(9)

    this.zombies.push({
      container: zombie,
      health: 2,
      speed: Phaser.Math.Between(65, 90)
    })

    this.updateHUD()
  }

  createHUD() {
    // GAME TITLE
    this.add.text(25, 20, 'LAST 60 SECONDS', {
      fontSize: '24px',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setScrollFactor(0)

    // HEALTH
    this.add.text(25, 65, 'HEALTH', {
      fontSize: '13px',
      color: '#ffffff'
    }).setScrollFactor(0)

    this.add.rectangle(
      125, 90, 200, 14, 0x333333
    ).setScrollFactor(0)

    this.healthFill = this.add.rectangle(
      25, 90, 200, 14, 0x35db76
    ).setOrigin(0, 0.5).setScrollFactor(0)

    this.healthText = this.add.text(
      25, 105, '100 / 100',
      { fontSize: '13px', color: '#ffffff' }
    ).setScrollFactor(0)

    // SURVIVAL TIMER
    this.timerText = this.add.text(
      520, 25, '00:00',
      { fontSize: '28px', color: '#ffffff' }
    ).setScrollFactor(0)

    // KILLS
    this.killText = this.add.text(
      1050, 25, 'KILLS: 0',
      { fontSize: '18px', color: '#ffffff' }
    ).setScrollFactor(0)

    // ZOMBIES
    this.zombieText = this.add.text(
      1050, 55, 'ZOMBIES: 0',
      { fontSize: '18px', color: '#ff5555' }
    ).setScrollFactor(0)

    // SHOOTING MODE
    this.modeText = this.add.text(
      1050, 90, 'MODE: AUTO [F]',
      { fontSize: '15px', color: '#39d5ff' }
    ).setScrollFactor(0)
  }

  fireBullet(direction: number) {
    const bullet = this.add.circle(
      this.player.x + Math.cos(direction) * 25,
      this.player.y + Math.sin(direction) * 25,
      5,
      0xffd34e
    )

    bullet.setDepth(12)

    this.bullets.push({
      object: bullet,
      vx: Math.cos(direction) * 650,
      vy: Math.sin(direction) * 650,
      life: 1000
    })
  }

  shoot() {
    if (this.shootCooldown > 0) return

    let angle: number | null = null

    if (this.shootingMode === 'manual') {
      const pointer = this.input.activePointer

      angle = Phaser.Math.Angle.Between(
        this.player.x,
        this.player.y,
        pointer.worldX,
        pointer.worldY
      )

      if (!pointer.isDown) return
    } else {
      let nearest: Zombie | null = null
      let nearestDistance = 550

      for (const zombie of this.zombies) {
        const distance = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          zombie.container.x,
          zombie.container.y
        )

        if (distance < nearestDistance) {
          nearestDistance = distance
          nearest = zombie
        }
      }

      if (!nearest) return

      angle = Phaser.Math.Angle.Between(
        this.player.x,
        this.player.y,
        nearest.container.x,
        nearest.container.y
      )
    }

    if (angle === null) return

    this.player.rotation = angle
    this.fireBullet(angle)

    this.shootCooldown = 280
  }

  updateBullets(delta: number) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i]

      bullet.object.x += bullet.vx * delta / 1000
      bullet.object.y += bullet.vy * delta / 1000

      bullet.life -= delta

      let hit = false

      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const zombie = this.zombies[j]

        const distance = Phaser.Math.Distance.Between(
          bullet.object.x,
          bullet.object.y,
          zombie.container.x,
          zombie.container.y
        )

        if (distance < 19) {
          zombie.health--
          hit = true

          if (zombie.health <= 0) {
            zombie.container.destroy()
            this.zombies.splice(j, 1)
            this.kills++
            this.updateHUD()
          }

          break
        }
      }

      if (
        hit ||
        bullet.life <= 0 ||
        bullet.object.x < 0 ||
        bullet.object.x > 2400 ||
        bullet.object.y < 0 ||
        bullet.object.y > 1600
      ) {
        bullet.object.destroy()
        this.bullets.splice(i, 1)
      }
    }
  }

  updateHUD() {
    this.zombieText.setText(
      `ZOMBIES: ${this.zombies.length}`
    )

    this.killText.setText(`KILLS: ${this.kills}`)
  }

  update(_time: number, delta: number) {
    if (this.gameOver) {
      if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
        this.scene.restart()
      }
      return
    }

    this.survivalTime += delta
    this.shootCooldown -= delta
    this.contactCooldown -= delta

    // PLAYER MOVEMENT
    let vx = 0
    let vy = 0

    if (this.keys.A.isDown || this.keys.LEFT.isDown) vx = -1
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) vx = 1
    if (this.keys.W.isDown || this.keys.UP.isDown) vy = -1
    if (this.keys.S.isDown || this.keys.DOWN.isDown) vy = 1

    const length = Math.hypot(vx, vy)

    if (length > 0) {
      vx /= length
      vy /= length
    }

    this.player.x += vx * this.playerSpeed * delta / 1000
    this.player.y += vy * this.playerSpeed * delta / 1000

    this.player.x = Phaser.Math.Clamp(this.player.x, 20, 2380)
    this.player.y = Phaser.Math.Clamp(this.player.y, 20, 1580)

    // SWITCH SHOOTING MODE
    if (Phaser.Input.Keyboard.JustDown(this.modeKey)) {
      this.shootingMode =
        this.shootingMode === 'auto' ? 'manual' : 'auto'

      this.modeText.setText(
        `MODE: ${this.shootingMode.toUpperCase()} [F]`
      )
    }

    // SHOOT
    this.shoot()

    // ZOMBIE AI
    for (const zombie of this.zombies) {
      const dx = this.player.x - zombie.container.x
      const dy = this.player.y - zombie.container.y
      const distance = Math.hypot(dx, dy)

      if (distance > 0) {
        const angle = Math.atan2(dy, dx)

        zombie.container.x +=
          Math.cos(angle) * zombie.speed * delta / 1000

        zombie.container.y +=
          Math.sin(angle) * zombie.speed * delta / 1000
      }

      // PLAYER DAMAGE
      if (distance < 31 && this.contactCooldown <= 0) {
        this.playerHealth -= 10
        this.contactCooldown = 500

        this.healthFill.setScale(
          Math.max(0, this.playerHealth / this.maxHealth), 1
        )

        this.healthText.setText(
          `${Math.max(0, this.playerHealth)} / ${this.maxHealth}`
        )

        if (this.playerHealth <= 0) {
          this.endGame()
          return
        }
      }
    }

    // UPDATE BULLETS
    this.updateBullets(delta)

    // TIMER
    const seconds = Math.floor(this.survivalTime / 1000)

    const minutesText = String(Math.floor(seconds / 60)).padStart(2, '0')
    const secondsText = String(seconds % 60).padStart(2, '0')

    this.timerText.setText(
      `${minutesText}:${secondsText}`
    )
  }

  endGame() {
    this.gameOver = true

    this.add.rectangle(
      640, 360, 1280, 720, 0x000000, 0.8
    ).setScrollFactor(0).setDepth(100)

    const seconds = Math.floor(this.survivalTime / 1000)

    this.add.text(640, 260, 'GAME OVER', {
      fontSize: '56px',
      color: '#ff4444',
      fontStyle: 'bold'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101)

    this.add.text(640, 350,
      `SURVIVAL TIME: ${seconds} SECONDS\nZOMBIES KILLED: ${this.kills}`,
      {
        fontSize: '24px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 15
      }
    ).setOrigin(0.5).setScrollFactor(0).setDepth(101)

    this.add.text(640, 470, 'PRESS R TO RESTART', {
      fontSize: '22px',
      color: '#39d5ff'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101)
  }
}

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 1280,
  height: 720,
  parent: 'app',
  backgroundColor: '#171c1d',

  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },

  physics: {
    default: 'arcade',
    arcade: {
      debug: false
    }
  },

  scene: [GameScene]
}

new Phaser.Game(config)