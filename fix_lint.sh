sed -i 's/} catch {}/} catch (e) { \/* ignore *\/ }/g' src/lib/store.ts
sed -i 's/} catch {}/} catch (e) { \/* ignore *\/ }/g' src/components/ScreenSaver.tsx
