sed -i 's/} catch (err) {}/} catch (err) { \/* ignore *\/ }/g' src/lib/store.ts
sed -i 's/} catch (e) {}/} catch (e) { \/* ignore *\/ }/g' src/lib/store.ts
