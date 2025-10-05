import { Component, Inject, OnInit, OnDestroy, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Import GSAP and ScrollTrigger
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

@Component({
  selector: 'app-phoenix-renderer',
  standalone: true,
  templateUrl: './phoenix-renderer.html',
  styleUrls: ['./phoenix-renderer.css'],
  imports: [],
})
export class PhoenixRenderer implements OnInit, OnDestroy {
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private model: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private clock = new THREE.Clock();
  private rafId: number | null = null;

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.initThree();
      this.loadModelAndSetupScroll();
      window.addEventListener('resize', this.onWindowResize);
    }
  }

  ngOnDestroy(): void {
    // cleanup
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onWindowResize);
    ScrollTrigger.getAll().forEach((st) => st.kill());
    gsap.killTweensOf(this.model ?? {});
    // Dispose three objects if needed
  }

  private onWindowResize = () => {
    if (!this.renderer || !this.camera) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  };

  private initThree(): void {
    const canvas = document.getElementById('canvas-box') as HTMLCanvasElement | null;
    if (!canvas) {
      console.warn('Canvas element not found');
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;

    // Scene
    this.scene = new THREE.Scene();

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    this.scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0xffffff, 1);
    pointLight.position.set(60, 60, 60);
    this.scene.add(pointLight);

    // Camera
    this.camera = new THREE.PerspectiveCamera(75, width / height, 1, 5000);
    this.camera.position.set(0, 0, 850);
    this.scene.add(this.camera);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    // Start render loop
    this.animate();
  }

  private animate = () => {
    // request animation loop
    this.rafId = requestAnimationFrame(this.animate);

    const delta = this.clock.getDelta();
    if (this.mixer) this.mixer.update(delta);

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  };

    // Helper to move the phoenix smoothly
  private movePhoenix(targetPos: THREE.Vector3, targetYRotation: number, duration = 1.2) {
    if (!this.model) return;

    // Cancel any existing position/rotation tweens on the model
    gsap.killTweensOf(this.model.position);
    gsap.killTweensOf(this.model.rotation);

    // Animate position
    gsap.to(this.model.position, {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
      duration,
      ease: 'power2.inOut',
      overwrite: true,
    });

    // Animate rotation.y (radians)
    gsap.to(this.model.rotation, {
      y: targetYRotation,
      duration,
      ease: 'power2.inOut',
      overwrite: true,
    });
  }

  // Create ScrollTriggers for section1..section3
  private createScrollTriggers() {
    if (!this.model) return;

    const q = (sel: string) => document.querySelector(sel) as HTMLElement | null;
    const section1 = q('#section1');
    const section2 = q('#section2');
    const section3 = q('#section3');
    const section4 = q('#section4'); // optional if present

    if (!section1 || !section2 || !section3) {
      console.warn('Sections missing for ScrollTrigger setup.');
      return;
    }

    const debugMarkers = false;

    // Positions for clarity
    const POS = {
      s1: new THREE.Vector3(400, -200, 0),
      s2: new THREE.Vector3(-600, -200, 0),
      s3: new THREE.Vector3(400, -200, 0),
      s4: new THREE.Vector3(400, 600, 0),
    };

    // Small helper to snap instantly (used for fast scroll corrections)
    const snapTo = (pos: THREE.Vector3, rotY: number) => {
      if (!this.model) return;
      // kill ongoing tweens and set instantly
      gsap.killTweensOf(this.model.position);
      gsap.killTweensOf(this.model.rotation);
      gsap.set(this.model.position, { x: pos.x, y: pos.y, z: pos.z });
      gsap.set(this.model.rotation, { y: rotY });
    };

    // Section 1 trigger
    ScrollTrigger.create({
      trigger: section1,
      start: 'top bottom',
      markers: debugMarkers,
      onEnter: () => { /* scrolling down into s1 */ this.movePhoenix(POS.s1.clone(), Math.PI, 0.9); },
      onEnterBack: () => { /* scrolling up into s1 */ this.movePhoenix(POS.s1.clone(), Math.PI, 0.9); },
      onLeave: () => { /* fast scroll past s1 going down -> should be in s2 pose */ snapTo(POS.s2, Math.PI * 2); },
      onLeaveBack: () => { /* fast scroll past s1 going up -> above page top — snap to s1 */ snapTo(POS.s1, Math.PI); },
    });

    // Section 2 trigger
    ScrollTrigger.create({
      trigger: section2,
      start: 'top bottom',
      markers: debugMarkers,
      onEnter: () => { this.movePhoenix(POS.s2.clone(), Math.PI * 2, 1.0); },
      onEnterBack: () => { this.movePhoenix(POS.s2.clone(), Math.PI * 2, 1.0); },
      onLeave: () => { /* left section2 going down => now in s3 pose */ snapTo(POS.s3, Math.PI); },
      onLeaveBack: () => { /* left section2 going up => now in s1 pose */ snapTo(POS.s1, Math.PI); },
    });

    // Section 3 trigger (final resting)
    ScrollTrigger.create({
      trigger: section3,
      start: 'top bottom',
      markers: debugMarkers,
      onEnter: () => {
        // normal smooth move into section3
        this.movePhoenix(POS.s3.clone(), Math.PI, 1.0);
      },
      onEnterBack: () => {
        // scrolling up into section3 from below
        this.movePhoenix(POS.s3.clone(), Math.PI, 1.0);
      },
      onLeave: () => {
        // left section3 going down => user scrolled into section4 fast; if you want to prevent moving to s4, snap back to s3
        // Option A: snap to s4 pose (allow section4) -> snapTo(POS.s4, Math.PI);
        // Option B: keep phoenix at s3 (prevent moving) -> snapTo(POS.s3, Math.PI);
        snapTo(POS.s3, Math.PI); // keep it locked at s3 even if user scrolls past
      },
      onLeaveBack: () => {
        // user quickly scrolled up past section3 (towards section2): ensure s2 pose
        snapTo(POS.s2, Math.PI * 2);
      },
    });

    // Optional Section 4: keep it but ensure its backward behavior returns to s3
    if (section4) {
      ScrollTrigger.create({
        trigger: section4,
        start: 'top bottom',
        markers: debugMarkers,
        onEnter: () => { this.movePhoenix(POS.s4.clone(), Math.PI, 1.0); },
        onEnterBack: () => { this.movePhoenix(POS.s4.clone(), Math.PI, 1.0); },
        onLeave: () => { /* left forward into below page — keep s4 */ snapTo(POS.s4, Math.PI); },
        onLeaveBack: () => { /* scrolling up into s4 from below -> place back in s3 */ snapTo(POS.s3, Math.PI); },
      });
    }

    ScrollTrigger.defaults({ toggleActions: 'play none none reverse' });
  }

  // --- modify your loader callback to call createScrollTriggers once the model is added ---
  private loadModelAndSetupScroll(): void {
    const loader = new GLTFLoader();

    loader.load(
      '/models/phoenix_bird.glb',
      (gltf) => {
        this.model = gltf.scene;
        this.model.position.set(400, -200, 0); // initial: right side
        this.model.rotation.y = Math.PI; // face forward
        this.model.scale.set(1, 1, 1);
        this.scene.add(this.model);

        if (gltf.animations && gltf.animations.length) {
          this.mixer = new THREE.AnimationMixer(this.model);
          gltf.animations.forEach((clip) => {
            this.mixer!.clipAction(clip).play();
          });
        }

        // <-- important: only create ScrollTriggers after model is ready
        this.createScrollTriggers();
      },
      (xhr) => {
        if (xhr.total) {
          console.log(`Model loading: ${(xhr.loaded / xhr.total) * 100}%`);
        }
      },
      (error) => {
        console.error('An error happened while loading the model', error);
      }
    );
  }
}
